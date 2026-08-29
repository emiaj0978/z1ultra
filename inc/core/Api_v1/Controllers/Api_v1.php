<?php
namespace Core\Api_v1\Controllers;

use CodeIgniter\API\ResponseTrait;

class Api_v1 extends \CodeIgniter\Controller
{
    use ResponseTrait;

    public $config;
    public $db;

    public function __construct()
    {
        $this->config = parse_config(include realpath(__DIR__ . "/../Config.php"));
        $this->db = \Config\Database::connect();
    }

    private function validate_token()
    {
        $token = $this->request->getGet('access_token') ?: $this->request->getPost('access_token');
        if (!$token) {
            return false;
        }
        $team = db_get("*", "sp_team", ["ids" => $token]);
        return $team ? $team : false;
    }

    // --- AUTH ---
    public function login()
    {
        $email = post("email");
        $password = post("password");

        $user = db_get("*", "sp_users", ["email" => $email, "status" => 2]);
        if (!$user || !password_verify($password, $user->password)) {
            return $this->failUnauthorized("Invalid credentials");
        }

        $team = db_get("*", "sp_team", ["owner" => $user->id]);
        return $this->respond([
            "status" => "success",
            "access_token" => $team->ids,
            "user" => [
                "name" => $user->fullname,
                "email" => $user->email
            ]
        ]);
    }

    // --- FORMS ---
    public function create_form()
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $name = post("form_name");
        $slug = post("slug") ?: url_title($name, '-', true);

        $data = [
            "ids" => ids(),
            "team_id" => $team->id,
            "name" => $name,
            "slug" => $slug,
            "status" => 1,
            "created" => time(),
            "changed" => time()
        ];

        $id = db_insert("sp_forms", $data);
        return $this->respond(["status" => "success", "form_id" => $data['ids']]);
    }

    public function add_fields($form_ids)
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $form = db_get("*", "sp_forms", ["ids" => $form_ids, "team_id" => $team->id]);
        if (!$form)
            return $this->failNotFound("Form not found");

        $fields = $this->request->getPost('fields'); // Expecting array
        if (!is_array($fields))
            $fields = [post("field")];

        foreach ($fields as $index => $field) {
            db_insert("sp_form_fields", [
                "form_id" => $form->id,
                "type" => $field['type'] ?? 'text',
                "label" => $field['label'] ?? '',
                "name" => $field['name'] ?? 'field_' . uniqid(),
                "required" => $field['required'] ? 1 : 0,
                "sort_order" => $index
            ]);
        }

        return $this->respond(["status" => "success", "message" => "Fields added"]);
    }

    // --- WHATSAPP ---
    // --- WHATSAPP INSTANCE ---
    public function whatsapp_connect()
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        // This usually returns a QR code or status if already connected
        $instance_id = post("instance_id") ?: strtoupper(uniqid());

        // Ensure session exists
        $session = db_get("*", TB_WHATSAPP_SESSIONS, ["instance_id" => $instance_id]);
        if (!$session) {
            db_insert(TB_WHATSAPP_SESSIONS, [
                "ids" => ids(),
                "instance_id" => $instance_id,
                "team_id" => $team->id,
                "status" => 0
            ]);
        }

        return $this->respond([
            "status" => "success",
            "instance_id" => $instance_id,
            "qr_code_url" => base_url("whatsapp_profiles/get_qrcode/" . $instance_id)
        ]);
    }

    public function whatsapp_status($instance_id)
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $account = db_get("*", TB_ACCOUNTS, ["token" => $instance_id, "team_id" => $team->id]);

        if ($account) {
            return $this->respond([
                "instance_id" => $instance_id,
                "status" => "connected",
                "phone" => $account->username,
                "data" => json_decode($account->data)
            ]);
        }

        return $this->respond([
            "instance_id" => $instance_id,
            "status" => "disconnected"
        ]);
    }

    public function whatsapp_disconnect()
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $instance_id = post("instance_id");
        if (!$instance_id)
            return $this->failValidationError("Instance ID required");

        wa_get_curl("logout", ["instance_id" => $instance_id, "access_token" => $team->ids]);

        // Cleanup DB
        db_delete(TB_ACCOUNTS, ["token" => $instance_id, "team_id" => $team->id]);
        db_delete(TB_WHATSAPP_SESSIONS, ["instance_id" => $instance_id]);

        return $this->respond(["status" => "success", "message" => "Disconnected"]);
    }

    // --- WHATSAPP MESSAGING (ADVANCED) ---
    public function send_message_advanced($type)
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $instance_id = post("instance_id");
        $to = post("to"); // Phone or JID

        if (!$instance_id || !$to)
            return $this->failValidationError("Instance ID and To number required");

        $chat_id = (strpos($to, '@') !== false) ? $to : wa_format_number($to) . "@c.us";
        $access_token = $team->ids;

        $params = ["instance_id" => $instance_id, "access_token" => $access_token];
        $post_data = $this->request->getPost();
        $post_data['chat_id'] = $chat_id;

        $endpoint = "send_message"; // default

        switch ($type) {
            case 'text':
                $endpoint = "send_message";
                $post_data['caption'] = post("message"); // Map message to caption/text
                break;
            case 'image':
                $endpoint = "send_message"; // Typically handled by same endpoint with type=image or media_url
                if (!isset($post_data['media_url']))
                    return $this->failValidationError("media_url required for image");
                $post_data['type'] = 'image';
                break;
            case 'document':
                $endpoint = "send_message";
                if (!isset($post_data['media_url']))
                    return $this->failValidationError("media_url required for document");
                $post_data['type'] = 'document';
                break;
            case 'audio':
                $endpoint = "send_message";
                if (!isset($post_data['media_url']))
                    return $this->failValidationError("media_url required for audio");
                $post_data['type'] = 'audio';
                break;
            case 'location':
                $endpoint = "send_location";
                break;
            case 'contact':
                $endpoint = "send_contact";
                break;
            case 'poll':
                $endpoint = "send_poll";
                break;
            case 'reaction':
                $endpoint = "send_react";
                break;
        }

        $response = wa_post_curl($endpoint, $params, $post_data);
        return $this->respond((array) $response);
    }

    // --- GROUPS ---
    public function group_create()
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $response = wa_post_curl("group_create", [
            "instance_id" => post("instance_id"),
            "access_token" => $team->ids
        ], $this->request->getPost());

        return $this->respond((array) $response);
    }

    public function group_send()
    {
        // Wrapper for send message but specific to group JID validation if needed
        // For now, reuse advanced message with type=text and to=GroupIP
        return $this->send_message_advanced('text');
    }

    // --- NEWSLETTER ---
    public function newsletter_send()
    {
        // Broadcast to channel
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        // Reuse send logic but ensure JID is newsletter
        $to = post("to");
        if (strpos($to, '@newsletter') === false)
            return $this->failValidationError("Invalid Newsletter JID");

        return $this->send_message_advanced('text');
    }

    // --- CRM ---
    public function create_lead()
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $data = [
            "ids" => ids(),
            "team_id" => $team->id,
            "title" => post("name") ?: post("phone"),
            "phone" => post("phone"),
            "description" => post("message"),
            "status" => 1,
            "created" => time(),
            "changed" => time()
        ];

        db_insert("sp_crm_items", $data);
        return $this->respond(["status" => "success", "lead_id" => $data['ids']]);
    }

    // --- FORM EXTRAS ---
    public function share_form($id_or_slug)
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $form = db_get("*", "sp_forms", ["ids" => $id_or_slug, "team_id" => $team->id]);
        if (!$form)
            $form = db_get("*", "sp_forms", ["slug" => $id_or_slug, "team_id" => $team->id]);

        if (!$form)
            return $this->failNotFound("Form not found");

        $url = base_url("f/" . $form->slug);

        return $this->respond([
            "status" => "success",
            "url" => $url,
            "qr" => "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" . urlencode($url)
        ]);
    }

    public function form_analytics($id_or_slug)
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $form = db_get("*", "sp_forms", ["ids" => $id_or_slug, "team_id" => $team->id]);
        if (!$form)
            $form = db_get("*", "sp_forms", ["slug" => $id_or_slug, "team_id" => $team->id]);
        if (!$form)
            return $this->failNotFound();

        $whatsapp_model = new \Core\Whatsapp_forms\Models\Whatsapp_formsModel();
        $analytics = $whatsapp_model->get_form_analytics($form->id);

        return $this->respond($analytics);
    }

    public function get_form_details($id_or_slug)
    {
        $team = $this->validate_token();
        if (!$team)
            return $this->failUnauthorized();

        $form = db_get("*", "sp_forms", ["ids" => $id_or_slug, "team_id" => $team->id]);
        if (!$form)
            $form = db_get("*", "sp_forms", ["slug" => $id_or_slug, "team_id" => $team->id]);
        if (!$form)
            return $this->failNotFound();

        $fields = db_fetch("*", "sp_form_fields", ["form_id" => $form->id], "sort_order", "ASC");

        return $this->respond([
            "form" => $form,
            "fields" => $fields,
            "settings" => json_decode($form->settings)
        ]);
    }

    public function create_rzp_order()
    {
        // Public endpoint for payments (secured by Key/Secret on server side or Form settings)
        // But typically this requires auth or at least form context.
        // Let's assume this is called with form_id

        $form_id = post("form_id");
        if (!$form_id)
            return $this->failValidationError("Form ID required");

        // Try to find form by UUID (ids)
        $form = db_get("*", "sp_forms", ["ids" => $form_id]);
        if (!$form)
            return $this->failNotFound("Form not found");

        $settings = json_decode($form->settings);
        if (empty($settings->payment_status) || empty($settings->rzp_key_id) || empty($settings->rzp_key_secret)) {
            return $this->fail("Payment not configured for this form");
        }

        $amount = post("amount") ?: ($settings->payment_amount * 100);
        $currency = post("currency") ?: ($settings->payment_currency ?: 'INR');

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, 'https://api.razorpay.com/v1/orders');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
        curl_setopt($ch, CURLOPT_USERPWD, $settings->rzp_key_id . ':' . $settings->rzp_key_secret);
        curl_setopt($ch, CURLOPT_POST, 1);
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query([
            'amount' => $amount,
            'currency' => $currency,
            'receipt' => 'api_rcpt_' . uniqid(),
            'payment_capture' => 1
        ]));

        $result = curl_exec($ch);
        curl_close($ch);

        return $this->respond(json_decode($result, true));
    }

    public function submit_form($id_or_slug)
    {
        // Public API submission
        $form = db_get("*", "sp_forms", ["ids" => $id_or_slug, "status" => 1]);
        if (!$form)
            $form = db_get("*", "sp_forms", ["slug" => $id_or_slug, "status" => 1]);
        if (!$form)
            return $this->failNotFound("Form not found or inactive");

        // Reusing logic? No, let's keep it dedicated API logic for cleanliness
        $post_data = $this->request->getPost();

        // Save Submission
        $sub_id = ids();
        $db_id = db_insert("sp_form_submissions", [
            "ids" => $sub_id,
            "team_id" => $form->team_id,
            "form_id" => $form->id,
            "source" => "API",
            "ip_address" => $this->request->getIPAddress(),
            "created" => time()
        ]);

        // Save Values
        $fields = db_fetch("*", "sp_form_fields", ["form_id" => $form->id]);
        foreach ($fields as $f) {
            $val = $post_data[$f->name] ?? ($post_data[$f->variable_key ?? ''] ?? ''); // Try name then var key
            if ($val) {
                db_insert("sp_form_submission_values", [
                    "submission_id" => $db_id,
                    "field_name" => $f->name,
                    "field_value" => is_array($val) ? json_encode($val) : $val
                ]);
            }
        }

        // CRM Creation
        // Simple mapping
        $name = $post_data['name'] ?? ($post_data['full_name'] ?? 'API Lead');
        $phone = $post_data['phone'] ?? ($post_data['whatsapp'] ?? '');

        if ($phone) {
            db_insert("sp_crm_items", [
                'ids' => uniqid(),
                'team_id' => $form->team_id,
                'title' => $name,
                'phone' => $phone,
                'description' => "Source: API Form " . $form->name,
                'status' => 1,
                'created' => time(),
                'changed' => time()
            ]);
        }

        return $this->respond(["status" => "success", "message" => "Submitted successfully", "submission_id" => $sub_id]);
    }
}
