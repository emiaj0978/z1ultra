<style>
    .webhook-card {
        border-radius: 14px;
        border: 1px solid #e2e8f0;
        transition: all 0.3s ease;
    }
    .webhook-card:hover {
        box-shadow: 0 8px 30px rgba(0,0,0,0.08);
        transform: translateY(-2px);
    }
    .webhook-url-box {
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        background: #f1f5f9;
        padding: 8px 14px;
        border-radius: 10px;
        word-break: break-all;
        color: #3b82f6;
    }
    .event-tag {
        font-size: 10px;
        padding: 2px 8px;
        border-radius: 12px;
        background: #ede9fe;
        color: #6d28d9;
        font-weight: 600;
    }
    .webhook-stat {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #64748b;
    }
    .test-result {
        border-radius: 10px;
        padding: 12px;
        font-size: 13px;
        margin-top: 12px;
    }
    .test-result.success { background: #f0fdf4; border: 1px solid #bbf7d0; color: #166534; }
    .test-result.error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    @keyframes slideIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
    .webhook-card { animation: slideIn 0.3s ease forwards; }
</style>

<div class="d-flex justify-content-between align-items-center mb-4">
    <div>
        <h5 class="fw-bold mb-1"><i class="fad fa-satellite-dish text-info me-2"></i> <?php _e("Webhooks") ?></h5>
        <p class="text-muted small mb-0"><?php _e("Send real-time event notifications to external URLs") ?></p>
    </div>
    <button class="btn btn-primary b-r-10" data-bs-toggle="modal" data-bs-target="#createWebhookModal">
        <i class="fad fa-plus me-1"></i> <?php _e("Create Webhook") ?>
    </button>
</div>

<!-- Info card -->
<div class="alert border-0 b-r-10 mb-4" style="background: linear-gradient(135deg, rgba(14, 165, 233, 0.08), rgba(99, 102, 241, 0.08)); border: 1px solid rgba(14, 165, 233, 0.15) !important;">
    <div class="d-flex align-items-start gap-2">
        <i class="fad fa-info-circle text-info mt-1"></i>
        <div>
            <strong class="small"><?php _e("How Webhooks Work") ?></strong>
            <p class="small text-muted mb-0"><?php _e("Webhooks send HTTP POST requests to your specified URL when events occur (new message, lead created, etc.). You can use them to integrate with external services like Zapier, Make, or your own backend.") ?></p>
        </div>
    </div>
</div>

<?php if (empty($webhooks)): ?>
    <div class="text-center p-5">
        <div style="font-size: 64px; opacity: 0.1;"><i class="fad fa-satellite-dish"></i></div>
        <h5 class="text-muted"><?php _e("No webhooks yet") ?></h5>
        <p class="text-muted"><?php _e("Create your first webhook to start receiving event notifications") ?></p>
        <button class="btn btn-primary b-r-10" data-bs-toggle="modal" data-bs-target="#createWebhookModal">
            <i class="fad fa-plus me-1"></i> <?php _e("Create Webhook") ?>
        </button>
    </div>
<?php else: ?>
    <div class="row g-3">
        <?php foreach ($webhooks as $wh): ?>
            <div class="col-md-6">
                <div class="card webhook-card">
                    <div class="card-body p-4">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <div>
                                <h6 class="fw-bold mb-1">
                                    <i class="fad fa-satellite-dish me-1" style="color: #0ea5e9;"></i>
                                    <?php echo htmlspecialchars($wh['name']) ?>
                                </h6>
                                <div class="d-flex flex-wrap gap-3 mt-1">
                                    <span class="webhook-stat">
                                        <i class="fad fa-paper-plane"></i>
                                        <?php echo $wh['fire_count'] ?? 0 ?> <?php _e("deliveries") ?>
                                    </span>
                                    <?php if (!empty($wh['last_fired'])): ?>
                                    <span class="webhook-stat">
                                        <i class="fad fa-clock"></i>
                                        <?php _e("Last") ?>: <?php echo date('M j H:i', $wh['last_fired']) ?>
                                    </span>
                                    <?php endif; ?>
                                    <?php if (!empty($wh['secret'])): ?>
                                    <span class="webhook-stat">
                                        <i class="fad fa-shield-check text-success"></i>
                                        <?php _e("Signed") ?>
                                    </span>
                                    <?php endif; ?>
                                </div>
                            </div>
                            <div class="form-check form-switch">
                                <input class="form-check-input" type="checkbox" <?php echo ($wh['status'] ?? 1) ? 'checked' : '' ?>
                                    onchange="toggleWebhook('<?php echo $wh['ids'] ?>')">
                            </div>
                        </div>

                        <div class="webhook-url-box mb-3">
                            <?php echo htmlspecialchars($wh['url']) ?>
                        </div>

                        <?php 
                        $events = json_decode($wh['events'] ?? '[]', true);
                        if (!empty($events) && is_array($events)):
                        ?>
                        <div class="d-flex gap-1 flex-wrap mb-3">
                            <?php foreach ($events as $event): ?>
                            <span class="event-tag"><?php echo htmlspecialchars($event) ?></span>
                            <?php endforeach; ?>
                        </div>
                        <?php endif; ?>

                        <div id="testResult-<?php echo $wh['ids'] ?>" class="d-none"></div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-outline-info b-r-8" onclick="testWebhook('<?php echo $wh['ids'] ?>')">
                                <i class="fad fa-bolt me-1"></i> <?php _e("Test") ?>
                            </button>
                            <button class="btn btn-sm btn-outline-danger b-r-8" onclick="deleteWebhook('<?php echo $wh['ids'] ?>')">
                                <i class="fad fa-trash me-1"></i> <?php _e("Delete") ?>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
<?php endif; ?>

<!-- Create Webhook Modal -->
<div class="modal fade" id="createWebhookModal" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content shadow-lg" style="border-radius: 16px; border: none;">
            <div class="modal-header border-bottom-0 p-4">
                <h5 class="modal-title fw-bold"><i class="fad fa-satellite-dish text-info me-2"></i> <?php _e("Create Webhook") ?></h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body p-4 pt-0">
                <form action="<?php echo base_url('api_automation/save_webhook') ?>" method="post" class="actionForm" data-redirect="<?php echo base_url('api_automation/webhooks') ?>">
                    <div class="mb-3">
                        <label class="form-label fw-bold"><?php _e("Webhook Name") ?> <span class="text-danger">*</span></label>
                        <input type="text" name="name" class="form-control b-r-10" placeholder="e.g. Zapier Integration, My Backend" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-bold"><?php _e("Endpoint URL") ?> <span class="text-danger">*</span></label>
                        <input type="url" name="url" class="form-control b-r-10" placeholder="https://your-server.com/webhook" required>
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-bold"><?php _e("Events") ?></label>
                        <div class="d-flex flex-wrap gap-2">
                            <?php 
                            $available_events = ['message.received', 'message.sent', 'lead.created', 'lead.updated', 'contact.created', 'automation.triggered', 'campaign.completed'];
                            foreach ($available_events as $evt): 
                            ?>
                            <div class="form-check">
                                <input class="form-check-input" type="checkbox" name="events[]" value="<?php echo $evt ?>" id="evt-<?php echo str_replace('.', '-', $evt) ?>">
                                <label class="form-check-label small" for="evt-<?php echo str_replace('.', '-', $evt) ?>"><?php echo $evt ?></label>
                            </div>
                            <?php endforeach; ?>
                        </div>
                        <small class="text-muted"><?php _e("Leave empty to receive all events.") ?></small>
                    </div>
                    <div class="mb-4">
                        <label class="form-label fw-bold"><?php _e("Secret (optional)") ?></label>
                        <input type="text" name="secret" class="form-control b-r-10" placeholder="sha256 signing secret">
                        <small class="text-muted"><?php _e("Used to sign payloads via X-Webhook-Signature header for verification.") ?></small>
                    </div>
                    <button type="submit" class="btn btn-primary w-100 b-r-10 py-2 fw-bold" style="background: linear-gradient(135deg, #0ea5e9, #6366f1); border: none;">
                        <i class="fad fa-plus-circle me-1"></i> <?php _e("Create Webhook") ?>
                    </button>
                </form>
            </div>
        </div>
    </div>
</div>

<script>
function toggleWebhook(ids) {
    fetch('<?php echo base_url('api_automation/toggle_webhook') ?>', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest' },
        body: 'ids=' + ids + '&csrf=<?php echo csrf_hash() ?>'
    });
}

function testWebhook(ids) {
    const resultDiv = document.getElementById('testResult-' + ids);
    resultDiv.className = 'test-result success';
    resultDiv.innerHTML = '<i class="fad fa-spinner-third fa-spin me-1"></i> Sending test...';
    resultDiv.classList.remove('d-none');

    fetch('<?php echo base_url('api_automation/test_webhook') ?>', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest' },
        body: 'ids=' + ids + '&csrf=<?php echo csrf_hash() ?>'
    })
    .then(r => r.json())
    .then(data => {
        if (data.status === 'success') {
            resultDiv.className = 'test-result success';
            resultDiv.innerHTML = '<i class="fad fa-check-circle me-1"></i> ' + (data.message || 'Test sent');
        } else {
            resultDiv.className = 'test-result error';
            resultDiv.innerHTML = '<i class="fad fa-times-circle me-1"></i> ' + (data.message || 'Failed');
        }
        setTimeout(() => resultDiv.classList.add('d-none'), 5000);
    })
    .catch(() => {
        resultDiv.className = 'test-result error';
        resultDiv.textContent = 'Request failed';
    });
}

function deleteWebhook(ids) {
    if (!confirm('<?php _e("Delete this webhook?") ?>')) return;
    
    fetch('<?php echo base_url('api_automation/delete_webhook') ?>', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest' },
        body: 'ids=' + ids + '&csrf=<?php echo csrf_hash() ?>'
    })
    .then(r => r.json())
    .then(data => { if (data.status === 'success') location.reload(); });
}
</script>
