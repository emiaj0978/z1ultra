/**
 * Bot Builder v3 — Typebot-Level Canvas Engine
 * Full drag-drop, connect, undo/redo, keyboard shortcuts, auto-save, simulator
 */

(function() {
'use strict';

// ===================== STATE =====================
window.BotBuilder = {
    nodes: {},
    edges: [],
    selectedNode: null,
    zoom: 1,
    panX: 0,
    panY: 0,
    isDraggingNode: false,
    undoStack: [],
    redoStack: [],
    dirty: false,
    autoSaveTimer: null,
    snapGrid: 20
};

const BB = window.BotBuilder;
const $ = (s, p) => (p || document).querySelector(s);
const $$ = (s, p) => (p || document).querySelectorAll(s);

const canvasContainer = $('#bot-canvas-container');
const canvas = $('#bot-canvas');
const svg = $('#connections');
const inspectorPanel = $('#inspector');
const inspectorForm = $('#inspector-form');

// ===================== NODE CONFIGS =====================
const NODE_DEFS = {
    start:        { icon:'fad fa-flag',              label:'Inicio' },
    end:          { icon:'fad fa-stop-circle',      label:'Fin' },
    text:         { icon:'fad fa-comment-alt',      label:'Texto',         defaults:{text:'¡Hola!'} },
    image:        { icon:'fad fa-image',            label:'Imagen',        defaults:{url:'',caption:''} },
    video:        { icon:'fad fa-video',            label:'Video',        defaults:{url:'',caption:''} },
    embed:        { icon:'fad fa-laptop-code',      label:'Insertar',        defaults:{url:'',embed_type:'link',title:'',description:''} },
    audio:        { icon:'fad fa-headphones',       label:'Audio',        defaults:{url:''} },
    input_text:   { icon:'fad fa-font',             label:'Entrada Texto',   defaults:{question:'¿Cuál es tu nombre?',variable:'nombre',placeholder:'Escribe tu respuesta...',button_label:'Enviar',long_text:'false',input_mode:'text',allow_audio:'false',allow_attachments:'false',retry_message:'Por favor ingresa una respuesta válida.',required:'true',min_length:'',max_length:'',regex:'',regex_error:'El formato no coincide con el esperado.'} },
    input_number: { icon:'fad fa-hashtag',           label:'Entrada Número', defaults:{question:'Ingresa un número',variable:'numero',min:'',max:'',step:'',placeholder:'Escribe un número...',button_label:'Enviar',input_mode:'numeric',allow_audio:'false',allow_attachments:'false',retry_message:'Por favor ingresa un número válido.',required:'true'} },
    input_email:  { icon:'fad fa-envelope',          label:'Entrada Correo',  defaults:{question:'¿Cuál es tu correo?',variable:'correo',placeholder:'nombre@empresa.com',button_label:'Enviar',input_mode:'email',allow_audio:'false',allow_attachments:'false',retry_message:'Este correo no parece válido. ¿Puedes revisarlo?',required:'true'} },
    input_website:{ icon:'fad fa-link',              label:'Entrada Web',defaults:{question:'Ingresa tu sitio web',variable:'website',placeholder:'https://...',button_label:'Enviar',input_mode:'url',allow_audio:'false',allow_attachments:'false',retry_message:'Por favor ingresa una URL válida que empiece con https://.',required:'true'} },
    input_date:   { icon:'fad fa-calendar-alt',      label:'Entrada Fecha',   defaults:{question:'Selecciona una fecha',variable:'fecha',format:'YYYY-MM-DD',button_label:'Enviar',allow_audio:'false',allow_attachments:'false',retry_message:'Por favor ingresa una fecha válida.',required:'true',min_date:'',max_date:''} },
    input_time:   { icon:'fad fa-clock',             label:'Entrada Hora',   defaults:{question:'Selecciona una hora',variable:'hora',format:'HH:mm',button_label:'Enviar',allow_audio:'false',allow_attachments:'false',retry_message:'Por favor ingresa una hora válida.',required:'true',min_time:'',max_time:''} },
    input_phone:  { icon:'fad fa-phone-alt',         label:'Entrada Tel.',  defaults:{question:'Ingresa tu teléfono',variable:'telefono',placeholder:'+1...',button_label:'Enviar',input_mode:'tel',allow_audio:'false',allow_attachments:'false',retry_message:'Por favor ingresa un número válido.',required:'true',country_code:''} },
    buttons:      { icon:'fad fa-check-square',      label:'Botones',      defaults:{text:'Elige:',options:'Sí, No',variable:'seleccion',required:'true'} },
    pic_choice:   { icon:'fad fa-images',            label:'Elegir Img',   defaults:{question:'Elige una opción:',variable:'eleccion',choices:'Opción 1|https://placehold.co/100,Opción 2|https://placehold.co/100',multiple:'false',required:'true'} },
    payment:      { icon:'fad fa-credit-card',       label:'Pago',      defaults:{amount:'',currency:'MXN',description:'Pago',variable:'estado_pago',provider:'stripe',payment_link:'',success_message:'¡Pago recibido! Gracias.',failure_message:'Pago fallido. Por favor intenta de nuevo.'} },
    rating:       { icon:'fad fa-star',              label:'Calificación',       defaults:{question:'Califica tu experiencia',variable:'calificacion',max_stars:'5',style:'stars',one_click:'true',required:'true'} },
    file_upload:  { icon:'fad fa-cloud-upload-alt',  label:'Subir Archivo',  defaults:{question:'Sube un archivo',variable:'url_archivo',allowed_types:'image,document,pdf',max_size:'10',required:'true'} },
    cards:        { icon:'fad fa-id-card',           label:'Tarjetas',        defaults:{cards_data:'Tarjeta 1|Descripción|https://placehold.co/200|Texto Botón',variable:'eleccion_tarjeta',required:'true'} },
    list:         { icon:'fad fa-list',             label:'Lista',         defaults:{text:'Seleccionar:',button_text:'Menú',sections:'Sección 1|Opción A,Opción B'} },
    input:        { icon:'fad fa-keyboard',         label:'Entrada Usr.',   defaults:{question:'¿Cuál es tu nombre?',variable:'nombre',input_type:'text'} },
    condition:    { icon:'fad fa-filter',            label:'Condición',    defaults:{variable:'entrada',operator:'==',expected:''} },
    delay:        { icon:'fad fa-hourglass-half',    label:'Esperar',         defaults:{seconds:3} },
    ai_reply:     { icon:'fad fa-sparkles',         label:'Resp. IA',     defaults:{prompt:'',model:'gemini',temperature:0.7,max_tokens:500} },
    ai_appointment_assistant: { icon:'fas fa-calendar-check', label:'Asist. Citas IA', defaults:{api_key:'',model:'gpt-4o-mini',business_name:'tu negocio',service_context:'Agenda citas para clientes. Confirma nombre, telefono, fecha, hora y motivo antes de agendar.',timezone:'America/Lima',duration:'30',welcome_message:'Hola, soy el asistente de citas. ¿Que servicio deseas agendar?',fallback_message:'No pude procesar tu solicitud. ¿Puedes indicarme nombre, telefono, fecha, hora y motivo?',name_variable:'nombre',phone_variable:'telefono',date_variable:'fecha',time_variable:'hora',reason_variable:'motivo',ready_variable:'ready_to_book',reply_variable:'ai_cita_respuesta'} },
    webhook:      { icon:'fad fa-globe',            label:'Webhook',      defaults:{url:'',method:'POST',headers:'{}',body:'{}',variable:'respuesta_webhook'} },
    set_variable: { icon:'fad fa-pen-fancy',        label:'Establ. Var', defaults:{variable:'',value:''} },
    jump:         { icon:'fad fa-share',            label:'Saltar',         defaults:{target_node:''} },
    script:       { icon:'fad fa-code',             label:'Script',       defaults:{code:'// Escribe JS aquí\nreturn "hecho";',variable:'resultado_script',language:'javascript'} },
    ab_test:      { icon:'fad fa-random',           label:'Prueba AB',      defaults:{variant_a_pct:'50',variant_a_label:'Variante A',variant_b_label:'Variante B'} },
    typebot:      { icon:'fad fa-robot',            label:'Typebot',      defaults:{bot_id:'',return_data:'false'} },
    redirect:     { icon:'fad fa-external-link-alt',label:'Redirigir',     defaults:{url:'https://',send_url:'true',message:'Haz clic en el enlace:'} },
    return:       { icon:'fad fa-undo-alt',         label:'Volver',       defaults:{return_value:''} },
    command:      { icon:'fad fa-terminal',         label:'Comando',      defaults:{command_name:'',description:'Se activa cuando envían comando'} },
    reply:        { icon:'fad fa-reply',            label:'Respuesta',        defaults:{match_text:'',match_type:'exact',description:'Se activa en respuesta específica'} },
    invalid:      { icon:'fad fa-times-circle',     label:'Inválido',      defaults:{message:'Lo siento, no entendí eso. Intenta de nuevo.',retry:'true'} },
    intg_sheets:     { icon:'fas fa-table',           label:'Sheets',       defaults:{action:'append_row',spreadsheet_id:'',sheet_name:'Sheet1',values:'{{nombre}},{{correo}}',variable:'resultado_sheets'} },
    intg_analytics:  { icon:'fas fa-chart-bar',       label:'Analytics',    defaults:{tracking_id:'',event_name:'evento_bot',event_params:'{"categoria":"bot"}',variable:'resultado_analytics'} },
    intg_http:       { icon:'fas fa-bolt',            label:'Pet. HTTP', defaults:{url:'',method:'POST',headers:'{"Content-Type":"application/json"}',body:'{}',variable:'respuesta_http',timeout:'30'} },
    intg_email:      { icon:'fas fa-paper-plane',     label:'Correo',        defaults:{to:'',subject:'',body_text:'',from_name:'Bot',smtp_host:'',smtp_port:'587',smtp_user:'',smtp_pass:'',variable:'estado_correo'} },
    intg_zapier:     { icon:'fas fa-bolt',            label:'Zapier',       defaults:{webhook_url:'',payload:'{}',variable:'resultado_zapier'} },
    intg_make:       { icon:'fas fa-cogs',            label:'Make.com',     defaults:{webhook_url:'',payload:'{}',variable:'resultado_make'} },
    intg_pabbly:     { icon:'fas fa-link',            label:'Pabbly',       defaults:{webhook_url:'',payload:'{}',variable:'resultado_pabbly'} },
    intg_chatwoot:   { icon:'fas fa-comments',        label:'Chatwoot',     defaults:{api_url:'',api_token:'',account_id:'',action:'create_contact',payload:'{}',variable:'resultado_chatwoot'} },
    intg_pixel:      { icon:'fas fa-bullseye',        label:'Pixel',        defaults:{pixel_id:'',event_name:'Lead',event_params:'{"value":"1"}',access_token:'',variable:'resultado_pixel'} },
    intg_openai:     { icon:'fas fa-brain',           label:'OpenAI',       defaults:{api_key:'',model:'gpt-4o-mini',prompt:'',system_prompt:'Eres un asistente útil.',temperature:'0.7',max_tokens:'500',variable:'respuesta_openai'} },
    intg_calcom:     { icon:'fas fa-calendar-check',  label:'Cal.com',      defaults:{api_key:'',event_type_id:'',action:'get_availability',date:'',variable:'resultado_calcom'} },
    intg_google_calendar: { icon:'fab fa-google',     label:'Google Calendar', defaults:{action:'create_event',client_name:'{{nombre}}',client_phone:'{{telefono}}',date:'{{fecha}}',time:'{{hora}}',reason:'{{motivo}}',duration:'30',appointment_id:'{{appointment_id}}',confirmation_message:'Listo, tu cita fue agendada para el {{fecha}} a las {{hora}}. Gracias por agendar con nosotros, tendra una experiencia inolvidable.',alternatives_variable:'horarios_alternativos',variable:'resultado_calendar'} },
    intg_chatnode:   { icon:'fas fa-robot',           label:'ChatNode',     defaults:{api_key:'',bot_id:'',query:'{{ultimo_mensaje}}',variable:'respuesta_chatnode'} },
    intg_qrcode:     { icon:'fas fa-qrcode',          label:'Código QR',      defaults:{data:'{{website}}',size:'300',format:'png',variable:'url_qr'} },
    intg_dify:       { icon:'fas fa-magic',           label:'Dify.AI',      defaults:{api_url:'',api_key:'',query:'{{ultimo_mensaje}}',conversation_id:'',variable:'respuesta_dify'} },
    intg_mistral:    { icon:'fas fa-wind',            label:'Mistral',      defaults:{api_key:'',model:'mistral-medium',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'500',variable:'respuesta_mistral'} },
    intg_elevenlabs: { icon:'fas fa-volume-up',       label:'ElevenLabs',   defaults:{api_key:'',voice_id:'',text:'{{respuesta_ia}}',model_id:'eleven_multilingual_v2',variable:'url_audio'} },
    intg_anthropic:  { icon:'fas fa-feather-alt',     label:'Anthropic',    defaults:{api_key:'',model:'claude-3-5-sonnet-20241022',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'1024',variable:'respuesta_claude'} },
    intg_together:   { icon:'fas fa-users',           label:'Together',     defaults:{api_key:'',model:'meta-llama/Llama-3-70b-chat-hf',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'500',variable:'respuesta_together'} },
    intg_openrouter: { icon:'fas fa-route',           label:'OpenRouter',   defaults:{api_key:'',model:'openai/gpt-4o-mini',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'500',variable:'respuesta_openrouter'} },
    intg_nocodb:     { icon:'fas fa-database',        label:'NocoDB',       defaults:{api_url:'',api_token:'',table_id:'',action:'list',data:'{}',variable:'resultado_nocodb'} },
    intg_segment:    { icon:'fas fa-chart-pie',       label:'Segment',      defaults:{write_key:'',event_name:'Interaccion Bot',user_id:'{{telefono}}',properties:'{"fuente":"bot"}',variable:'resultado_segment'} },
    intg_groq:       { icon:'fas fa-microchip',       label:'Groq',         defaults:{api_key:'',model:'llama-3.1-70b-versatile',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'500',variable:'respuesta_groq'} },
    intg_zendesk:    { icon:'fas fa-headset',         label:'Zendesk',      defaults:{subdomain:'',api_token:'',email:'',action:'create_ticket',subject:'',body_text:'',variable:'resultado_zendesk'} },
    intg_posthog:    { icon:'fas fa-chart-line',      label:'Posthog',      defaults:{api_key:'',host:'https://app.posthog.com',event_name:'evento_bot',distinct_id:'{{telefono}}',properties:'{}',variable:'resultado_posthog'} },
    intg_perplexity: { icon:'fas fa-search',          label:'Perplexity',   defaults:{api_key:'',model:'llama-3.1-sonar-small-128k-online',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'500',variable:'respuesta_perplexity'} },
    intg_deepseek:   { icon:'fas fa-atom',            label:'DeepSeek',     defaults:{api_key:'',model:'deepseek-chat',prompt:'',system_prompt:'',temperature:'0.7',max_tokens:'500',variable:'respuesta_deepseek'} },
    intg_blink:      { icon:'fas fa-bolt',            label:'Blink',        defaults:{api_key:'',action:'send_notification',payload:'{}',variable:'resultado_blink'} },
    intg_gmail:      { icon:'fas fa-envelope-open',   label:'Gmail',        defaults:{to:'',subject:'',body_text:'',from_name:'Bot',oauth_token:'',variable:'estado_gmail'} },
    intg_woocommerce:{ icon:'fab fa-wordpress',       label:'WooCommerce',  defaults:{woo_action:'get_order',order_id:'{{order_id}}',search_query:'{{search_query}}',variable:'resultado_woo'} }
};

// ===================== UUID =====================
window.uuidv4 = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random()*16|0; return (c==='x'?r:(r&0x3|0x8)).toString(16);
});

// ===================== INIT =====================
document.addEventListener('DOMContentLoaded', () => {
    if(window.initialNodes) {
        window.initialNodes.forEach(n => {
            let data = {};
            try { data = JSON.parse(n.data); } catch(e){}
            data.uid = n.id;
            createNode(n.id, n.type, parseInt(n.pos_x), parseInt(n.pos_y), data, true);
        });
    }
    if(window.initialEdges) {
        window.initialEdges.forEach(e => {
            let h = e.condition_value || 'default';
            if(h==='output_1') h='default';
            BB.edges.push({ from: e.from_block_id, to: e.to_block_id, handle: h });
        });
        drawConnections();
    }
    setupCanvasPan();
    setupDragDrop();
    setupKeyboard();
    setupContextMenu();
    saveSnapshot();
});

// ===================== DRAG & DROP FROM SIDEBAR =====================
function setupDragDrop() {
    $$('.block-item').forEach(b => {
        b.addEventListener('dragstart', e => {
            e.dataTransfer.setData('block-type', b.dataset.type);
            e.dataTransfer.effectAllowed = 'copy';
        });
    });
    canvasContainer.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect='copy'; });
    canvasContainer.addEventListener('drop', e => {
        e.preventDefault();
        const type = e.dataTransfer.getData('block-type');
        if(!type) return;
        const rect = canvasContainer.getBoundingClientRect();
        const x = (e.clientX - rect.left - BB.panX) / BB.zoom;
        const y = (e.clientY - rect.top - BB.panY) / BB.zoom;
        const id = uuidv4();
        createNode(id, type, snap(x), snap(y));
        saveSnapshot();
        triggerAutoSave();
    });
}

function snap(v) { return Math.round(v / BB.snapGrid) * BB.snapGrid; }

// ===================== CREATE NODE =====================
function createNode(id, type, x, y, config = {}, isInit = false) {
    const def = NODE_DEFS[type] || { icon:'fad fa-cube', label:type };
    if(Object.keys(config).length === 0) {
        config = Object.assign({ uid: id }, def.defaults || {});
    }
    config.uid = id;

    const node = document.createElement('div');
    node.className = `bot-node type-${type}`;
    node.style.left = x + 'px';
    node.style.top = y + 'px';
    node.dataset.id = id;
    node.dataset.type = type;

    // Output handles
    let outHTML = '';
    const btnLikeTypes = ['buttons','list','pic_choice','cards'];
    if(type === 'condition') {
        outHTML = `
            <div class="handle out" data-handle="true" style="top:25px;background:#10b981;border-color:#10b981;" title="True"></div>
            <div class="handle-label" style="top:25px;right:18px;color:#10b981;">TRUE</div>
            <div class="handle out" data-handle="false" style="top:65px;background:#ef4444;border-color:#ef4444;" title="False"></div>
            <div class="handle-label" style="top:65px;right:18px;color:#ef4444;">FALSE</div>`;
    } else if(type === 'ab_test') {
        outHTML = `
            <div class="handle out" data-handle="variant_a" style="top:25px;background:#6366f1;border-color:#6366f1;" title="Variant A"></div>
            <div class="handle-label" style="top:25px;right:18px;color:#6366f1;">A</div>
            <div class="handle out" data-handle="variant_b" style="top:65px;background:#f59e0b;border-color:#f59e0b;" title="Variant B"></div>
            <div class="handle-label" style="top:65px;right:18px;color:#f59e0b;">B</div>`;
    } else if(btnLikeTypes.includes(type)) {
        // Generate per-button output handles
        outHTML = _buildBtnHandlesHTML(type, config);
    } else if(type !== 'end') {
        outHTML = '<div class="handle out" data-handle="default" style="top:50%;"></div>';
    }
    const noInputTypes = ['start','command','reply','invalid'];
    let inHTML = !noInputTypes.includes(type) ? '<div class="handle in" style="top:50%;"></div>' : '';

    let label = config.text || config.question || config.prompt || config.options || config.url || config.business_name || def.label || 'Configure...';
    if(typeof label !== 'string') label = String(label);
    let preview = label.substring(0, 40) + (label.length > 40 ? '...' : '');

    node.innerHTML = `
        <div class="node-header">
            <div class="node-icon"><i class="${def.icon}"></i></div>
            <span>${def.label}</span>
        </div>
        <div class="node-body">${escHtml(preview)}</div>
        <div class="handles-container">${inHTML}${outHTML}</div>`;

    canvas.appendChild(node);
    BB.nodes[id] = { id, type, x, y, config };

    enableNodeDrag(node);
    enableNodeClick(node);
    enableConnections(node);

    if(!isInit) markDirty();
}

function escHtml(s) {
    const d = document.createElement('div');
    d.textContent = s;
    return d.innerHTML;
}

// ===================== DYNAMIC BUTTON HANDLES =====================
const _btnColors = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316'];

function _getBtnOptions(type, config) {
    if(type === 'buttons') {
        return (config.options || '').split(',').map(s => s.trim()).filter(Boolean);
    } else if(type === 'pic_choice') {
        return (config.choices || '').split(',').map(s => s.trim().split('|')[0]).filter(Boolean);
    } else if(type === 'cards') {
        return (config.cards_data || '').split('\n').map(c => c.split('|')[0]).filter(Boolean);
    } else if(type === 'list') {
        // List sections: SectionTitle|Opt1,Opt2\nSectionTitle2|Opt3,Opt4
        const opts = [];
        (config.sections || '').split('\n').forEach(line => {
            const parts = line.split('|');
            if(parts[1]) parts[1].split(',').forEach(o => { if(o.trim()) opts.push(o.trim()); });
        });
        return opts.length ? opts : ['default'];
    }
    return [];
}

function _buildBtnHandlesHTML(type, config) {
    const options = _getBtnOptions(type, config);
    if(options.length === 0) {
        return '<div class="handle out" data-handle="default" style="top:50%;"></div>';
    }
    let html = '';
    const spacing = Math.max(30, 80 / options.length);
    options.forEach((opt, i) => {
        const topPx = 20 + i * spacing;
        const color = _btnColors[i % _btnColors.length];
        const shortLabel = opt.length > 12 ? opt.substring(0, 12) + '..' : opt;
        html += `<div class="handle out" data-handle="${escHtml(opt)}" style="top:${topPx}px;background:${color};border-color:${color};" title="${escHtml(opt)}"></div>`;
        html += `<div class="handle-label" style="top:${topPx}px;right:18px;color:${color};font-size:9px;">${escHtml(shortLabel)}</div>`;
    });
    return html;
}

/**
 * Rebuild output handles for button-like nodes when options change.
 * Preserves existing edge connections where possible.
 */
function rebuildButtonHandles(nodeId) {
    const n = BB.nodes[nodeId];
    if(!n) return;
    const btnLikeTypes = ['buttons','list','pic_choice','cards'];
    if(!btnLikeTypes.includes(n.type)) return;

    const el = document.querySelector(`[data-id="${nodeId}"]`);
    if(!el) return;

    const container = el.querySelector('.handles-container');
    if(!container) return;

    // Keep input handle
    const inHandle = container.querySelector('.handle.in');
    const inHTML = inHandle ? inHandle.outerHTML : '';

    // Build new output handles
    const outHTML = _buildBtnHandlesHTML(n.type, n.config);

    container.innerHTML = inHTML + outHTML;

    // Re-enable connection dragging on new handles
    enableConnections(el);

    // Adjust node height based on number of handles
    const options = _getBtnOptions(n.type, n.config);
    if(options.length > 2) {
        const minH = 40 + options.length * 30;
        el.style.minHeight = minH + 'px';
    } else {
        el.style.minHeight = '';
    }

    // Redraw connection lines
    drawConnections();
}

// ===================== NODE DRAG =====================
function enableNodeDrag(node) {
    let dragging = false, didMove = false, sx, sy;
    const header = node.querySelector('.node-header');

    header.addEventListener('mousedown', e => {
        if(e.button !== 0) return;
        dragging = true;
        didMove = false;
        sx = e.clientX; sy = e.clientY;
        BB.isDraggingNode = true;
        node.classList.add('dragging');
        selectNode(node.dataset.id);
        e.stopPropagation();
    });

    const onMove = e => {
        if(!dragging) return;
        didMove = true;
        const dx = (e.clientX - sx) / BB.zoom;
        const dy = (e.clientY - sy) / BB.zoom;
        const n = BB.nodes[node.dataset.id];
        n.x += dx; n.y += dy;
        node.style.left = n.x + 'px';
        node.style.top = n.y + 'px';
        sx = e.clientX; sy = e.clientY;
        requestAnimationFrame(drawConnections);
    };

    const onUp = () => {
        if(!dragging) return;
        dragging = false;
        BB.isDraggingNode = false;
        node.classList.remove('dragging');
        const n = BB.nodes[node.dataset.id];
        n.x = snap(n.x); n.y = snap(n.y);
        node.style.left = n.x + 'px';
        node.style.top = n.y + 'px';
        drawConnections();
        // If user clicked header without dragging, open the inspector
        if(!didMove) {
            openInspector(node.dataset.id);
        }
        triggerAutoSave();
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
}

// ===================== NODE CLICK / INSPECTOR =====================
function enableNodeClick(node) {
    node.addEventListener('mousedown', e => {
        if(e.target.classList.contains('handle')) return;
        selectNode(node.dataset.id);
        openInspector(node.dataset.id);
    });
}

function selectNode(id) {
    if(BB.selectedNode) {
        const prev = $(`[data-id="${BB.selectedNode}"]`);
        if(prev) prev.classList.remove('selected');
    }
    BB.selectedNode = id;
    const curr = $(`[data-id="${id}"]`);
    if(curr) curr.classList.add('selected');
}

function openInspector(id) {
    const node = BB.nodes[id];
    if(!node) return;
    inspectorPanel.classList.remove('hidden');
    const def = NODE_DEFS[node.type] || {};
    $('#inspector-title').innerHTML = `<i class="${def.icon || 'fad fa-cube'}" style="font-size:14px;"></i> ${def.label || node.type}`;

    const d = node.config;
    let html = `<div class="form-group"><label>ID de Nodo</label><input class="form-control" value="${id}" disabled style="font-family:monospace;font-size:10px;opacity:0.6;"></div>`;

    // Build fields per type
    if(node.type === 'text') {
        html += field('textarea', 'conf-text', 'Mensaje', d.text, 'Escribe tu mensaje...', 4);
        html += '<div class="form-hint">Usa {{variable}} para valores dinámicos</div>';
    }
    if(node.type === 'image') {
        html += field('input', 'conf-url', 'URL de Imagen', d.url, 'https://...');
        html += field('input', 'conf-caption', 'Leyenda', d.caption, 'Leyenda opcional');
    }
    if(node.type === 'video') {
        html += field('input', 'conf-url', 'URL de Video', d.url, 'https://...');
        html += field('input', 'conf-caption', 'Leyenda', d.caption, 'Leyenda opcional');
    }
    if(node.type === 'audio') {
        html += field('input', 'conf-url', 'URL de Audio', d.url, 'https://...');
    }
    if(node.type === 'embed') {
        html += field('input', 'conf-url', 'URL', d.url, 'https://example.com');
        html += select('conf-embed_type', 'Tipo de Inserción', d.embed_type, ['link','iframe','map','video']);
        html += field('input', 'conf-title', 'Título', d.title, 'Título vista previa');
        html += field('input', 'conf-description', 'Descripción', d.description, 'Descripción vista previa');
        html += '<div class="form-hint">Envía una vista previa de enlace o contenido insertado</div>';
    }
    // ——— Typebot-style Input Inspectors ———
    const inputTypes = ['input_text','input_number','input_email','input_website','input_date','input_time','input_phone'];
    if(inputTypes.includes(node.type)) {
        // Question / Message
        html += field('textarea', 'conf-question', 'Mensaje:', d.question || '', 'Escribe tu pregunta...', 3);
        html += varInsertHint('conf-question');
        html += buildInputInspector(node, id, d);
    }
    if(node.type === 'buttons') {
        html += field('textarea', 'conf-text', 'Message', d.text, 'Choose an option:', 3);
        html += varInsertHint('conf-text');
        html += '<div class="form-section"><div class="form-section-title"><i class="fas fa-check-square"></i> Elementos <span style="color:#94a3b8;font-weight:400;font-size:10px;">(máx 3 para WhatsApp)</span></div>';
        html += '<div id="dyn-btn-list"></div>';
        html += '<button type="button" class="btn-add-dynamic" onclick="dynBtnAdd()"><i class="fas fa-plus"></i> Añadir elemento</button>';
        html += '<input type="hidden" id="conf-options" value="' + escHtml(d.options||'') + '">';
        html += '</div>';
        html += varFieldWithPicker('conf-variable', 'Guardar selección en variable', d.variable || 'selection', id);
        html += `<div class="tb-toggle-row">
            <span class="tb-toggle-label"><i class="fas fa-asterisk" style="color:#ef4444"></i> Requerido</span>
            <label class="tb-toggle"><input type="checkbox" id="conf-required" data-bool="true" ${(d.required||'true')==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
        </div>`;
    }
    if(node.type === 'pic_choice') {
        html += field('textarea', 'conf-question', 'Pregunta', d.question, 'Elige una opción:', 3);
        html += varInsertHint('conf-question');
        html += '<div class="form-section"><div class="form-section-title"><i class="fas fa-images"></i> Opciones</div>';
        html += '<div id="dyn-pic-list"></div>';
        html += '<button type="button" class="btn-add-dynamic" onclick="dynPicAdd()"><i class="fas fa-plus"></i> Añadir opción</button>';
        html += '<input type="hidden" id="conf-choices" value="' + escHtml(d.choices||'') + '">';
        html += '</div>';
        html += varFieldWithPicker('conf-variable', 'Guardar elección en variable', d.variable || 'choice', id);
        html += `<div class="tb-toggle-row">
            <span class="tb-toggle-label"><i class="fas fa-layer-group"></i> Permitir múltiples</span>
            <label class="tb-toggle"><input type="checkbox" id="conf-multiple" data-bool="true" ${d.multiple==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
        </div>`;
    }
    if(node.type === 'payment') {
        html += '<div class="form-section"><div class="form-section-title"><i class="fas fa-credit-card"></i> Payment Settings</div>';
        html += '<div class="form-row">';
        html += field('input', 'conf-amount', 'Amount', d.amount, '9.99');
        html += select('conf-currency', 'Currency', d.currency, ['MXN','USD','EUR','GBP','INR','BRL','AED','SAR']);
        html += '</div>';
        html += field('input', 'conf-description', 'Description', d.description, 'Payment for service');
        html += select('conf-provider', 'Provider', d.provider, ['stripe','razorpay','paypal','manual']);
        html += field('input', 'conf-payment_link', 'Payment Link URL', d.payment_link || '', 'https://pay.stripe.com/...');
        html += '<div class="form-hint"><i class="fas fa-info-circle"></i> User receives this payment link. Flow continues after they reply "paid".</div>';
        html += '</div>';
        html += '<div class="form-section"><div class="form-section-title"><i class="fas fa-comment-dots"></i> Messages</div>';
        html += field('input', 'conf-success_message', 'Success message', d.success_message || 'Payment received! Thank you.', 'Payment received!');
        html += field('input', 'conf-failure_message', 'Failure message', d.failure_message || 'Payment failed. Please try again.', 'Payment failed.');
        html += '</div>';
        html += varFieldWithPicker('conf-variable', 'Save payment status to', d.variable || 'payment_status', id);
    }
    if(node.type === 'rating') {
        html += field('textarea', 'conf-question', 'Question', d.question, 'Rate your experience', 3);
        html += varInsertHint('conf-question');
        html += '<div class="form-group"><label>Preview:</label><div id="rating-preview-wrap" style="display:flex;gap:4px;padding:8px 0;"></div></div>';
        html += '<div class="form-row">';
        html += field('input', 'conf-max_stars', 'Max Rating', d.max_stars, '5');
        html += select('conf-style', 'Style', d.style, ['stars','numbers','emojis','thumbs']);
        html += '</div>';
        html += `<div class="tb-toggle-row">
            <span class="tb-toggle-label"><i class="fas fa-mouse-pointer"></i> One-click submit</span>
            <label class="tb-toggle"><input type="checkbox" id="conf-one_click" data-bool="true" ${(d.one_click||'true')==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
        </div>`;
        html += varFieldWithPicker('conf-variable', 'Save rating to', d.variable || 'rating', id);
    }
    if(node.type === 'file_upload') {
        html += field('textarea', 'conf-question', 'Question', d.question, 'Upload a file', 3);
        html += varInsertHint('conf-question');
        html += '<div class="form-section"><div class="form-section-title"><i class="fas fa-file-alt"></i> Allowed File Types</div>';
        const ftIcons = {image:'fa-image',video:'fa-video',audio:'fa-music',document:'fa-file-alt',pdf:'fa-file-pdf',spreadsheet:'fa-file-excel'};
        const allowedArr = (d.allowed_types||'image,document,pdf').split(',').map(s=>s.trim().toLowerCase());
        ['image','video','audio','document','pdf','spreadsheet'].forEach(ft => {
            html += `<div class="tb-toggle-row">
                <span class="tb-toggle-label"><i class="fas ${ftIcons[ft]||'fa-file'}"></i> ${ft.charAt(0).toUpperCase()+ft.slice(1)}</span>
                <label class="tb-toggle"><input type="checkbox" class="file-type-chk" data-ft="${ft}" ${allowedArr.includes(ft)?'checked':''}><span class="tb-toggle-track"></span></label>
            </div>`;
        });
        html += '<input type="hidden" id="conf-allowed_types" value="' + escHtml(d.allowed_types||'image,document,pdf') + '">';
        html += '</div>';
        html += field('input', 'conf-max_size', 'Max File Size (MB)', d.max_size, '10');
        html += `<div class="tb-toggle-row">
            <span class="tb-toggle-label"><i class="fas fa-asterisk" style="color:#ef4444"></i> Required</span>
            <label class="tb-toggle"><input type="checkbox" id="conf-required" data-bool="true" ${(d.required||'true')==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
        </div>`;
        html += varFieldWithPicker('conf-variable', 'Save file URL to', d.variable || 'file_url', id);
    }
    if(node.type === 'cards') {
        html += '<div class="form-section"><div class="form-section-title"><i class="fas fa-id-card"></i> Cards</div>';
        html += '<div id="dyn-cards-list"></div>';
        html += '<button type="button" class="btn-add-dynamic" onclick="dynCardAdd()"><i class="fas fa-plus"></i> Add card</button>';
        html += '<input type="hidden" id="conf-cards_data" value="' + escHtml(d.cards_data||'') + '">';
        html += '</div>';
        html += varFieldWithPicker('conf-variable', 'Save choice to', d.variable || 'card_choice', id);
        html += `<div class="tb-toggle-row">
            <span class="tb-toggle-label"><i class="fas fa-asterisk" style="color:#ef4444"></i> Required</span>
            <label class="tb-toggle"><input type="checkbox" id="conf-required" data-bool="true" ${(d.required||'true')==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
        </div>`;
    }
    if(node.type === 'list') {
        html += field('textarea', 'conf-text', 'Message', d.text, 'Select from the list:', 3);
        html += field('input', 'conf-button_text', 'Menu Button Text', d.button_text, 'Open Menu');
        html += field('textarea', 'conf-sections', 'Sections', d.sections, 'Section|Opt1,Opt2', 3);
        html += '<div class="form-hint">Format: Section Title|Option1,Option2</div>';
    }
    if(node.type === 'input') {
        html += field('textarea', 'conf-question', 'Question', d.question, 'Ask something...', 3);
        html += field('input', 'conf-variable', 'Save to Variable', d.variable, 'user_name');
        html += select('conf-input_type', 'Input Type', d.input_type, ['text','number','email','phone','date','url']);
    }
    if(node.type === 'condition') {
        html += '<div class="insp-alert info"><i class="fas fa-info-circle"></i>Connect <b>TRUE</b> (green) and <b>FALSE</b> (red) handles to different paths.</div>';
        html += field('input', 'conf-variable', 'Variable', d.variable, 'user_email');
        html += select('conf-operator', 'Operator', d.operator, ['==','!=','contains','starts_with','ends_with','>','<','>=','<=','is_empty','not_empty']);
        html += field('input', 'conf-expected', 'Expected Value', d.expected, 'yes');
    }
    if(node.type === 'delay') {
        html += field('input', 'conf-seconds', 'Delay (seconds)', d.seconds, '3');
    }
    if(node.type === 'ai_reply') {
        html += field('textarea', 'conf-prompt', 'System Prompt', d.prompt, 'You are a helpful assistant...', 5);
        html += select('conf-model', 'AI Model', d.model, ['gemini','gpt-3.5-turbo','gpt-4','gpt-4o']);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += '<div class="form-hint">Use {{variable}} in prompt for context</div>';
    }
    if(node.type === 'webhook') {
        html += field('input', 'conf-url', 'Webhook URL', d.url, 'https://api.example.com/hook');
        html += select('conf-method', 'Method', d.method, ['GET','POST','PUT','PATCH','DELETE']);
        html += field('textarea', 'conf-headers', 'Headers (JSON)', d.headers, '{"Authorization":"Bearer ..."}', 2);
        html += field('textarea', 'conf-body', 'Body (JSON)', d.body, '{"key":"{{variable}}"}', 3);
        html += field('input', 'conf-variable', 'Save Response To', d.variable, 'webhook_response');
    }
    if(node.type === 'set_variable') {
        html += field('input', 'conf-variable', 'Variable Name', d.variable, 'score');
        html += field('input', 'conf-value', 'Value', d.value, '100');
        html += '<div class="form-hint">Use {{other_var}} to reference other variables</div>';
    }
    if(node.type === 'jump') {
        const nodeOpts = Object.values(BB.nodes).filter(n=>n.id!==id).map(n=>`${n.id}|${(NODE_DEFS[n.type]||{}).label||n.type}: ${(n.config.text||n.config.question||'').substring(0,20)}`);
        html += selectCustom('conf-target_node', 'Jump To Node', d.target_node, nodeOpts);
    }
    if(node.type === 'script') {
        html += select('conf-language', 'Language', d.language, ['javascript','php']);
        html += field('textarea', 'conf-code', 'Code', d.code, '// Write code here...', 8);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'script_result');
        html += '<div class="form-hint">JavaScript runs in simulator. PHP runs on server.</div>';
    }
    if(node.type === 'ab_test') {
        html += '<div class="insp-alert info"><i class="fas fa-info-circle"></i>Traffic is split between Variant A and B based on percentage.</div>';
        html += field('input', 'conf-variant_a_pct', 'Variant A Percentage', d.variant_a_pct, '50');
        html += field('input', 'conf-variant_a_label', 'Variant A Label', d.variant_a_label, 'Variant A');
        html += field('input', 'conf-variant_b_label', 'Variant B Label', d.variant_b_label, 'Variant B');
        html += '<div class="form-hint">Variant B gets remaining percentage automatically.</div>';
    }
    if(node.type === 'typebot') {
        const botOpts = Object.values(BB.nodes).filter(n=>n.type==='start'&&n.id!==id).map(n=>`${n.id}|Start: ${(n.config.text||'').substring(0,20)}`);
        html += field('input', 'conf-bot_id', 'Target Bot ID', d.bot_id, 'Enter bot ID');
        html += select('conf-return_data', 'Return Data to Parent', d.return_data, ['true','false']);
        html += '<div class="form-hint">Link to another bot. User flows into that bot and optionally returns.</div>';
    }
    if(node.type === 'redirect') {
        html += field('input', 'conf-url', 'Redirect URL', d.url, 'https://example.com');
        html += field('textarea', 'conf-message', 'Message', d.message, 'Click the link below:', 2);
        html += select('conf-send_url', 'Send URL to User', d.send_url, ['true','false']);
        html += '<div class="form-hint">Sends a URL message to the user for redirection.</div>';
    }
    if(node.type === 'return') {
        html += field('input', 'conf-return_value', 'Return Value', d.return_value, 'done');
        html += '<div class="form-hint">Returns to the parent bot flow (if invoked via Typebot block).</div>';
    }
    if(node.type === 'command') {
        html += field('input', 'conf-command_name', 'Command Name', d.command_name, '/help');
        html += field('input', 'conf-description', 'Description', d.description, 'Triggered when user sends a command');
        html += '<div class="form-hint">Acts as an entry point when user sends the specified command.</div>';
    }
    if(node.type === 'reply') {
        html += field('input', 'conf-match_text', 'Match Text', d.match_text, 'hello');
        html += select('conf-match_type', 'Match Type', d.match_type, ['exact','contains','starts_with','regex']);
        html += field('input', 'conf-description', 'Description', d.description, 'Triggered on specific reply');
        html += '<div class="form-hint">Entry point triggered when user message matches the pattern.</div>';
    }
    if(node.type === 'invalid') {
        html += field('textarea', 'conf-message', 'Error Message', d.message, 'Sorry, I didn\'t understand that.', 3);
        html += select('conf-retry', 'Retry Previous Step', d.retry, ['true','false']);
        html += '<div class="form-hint">Shown when user input doesn\'t match any expected option. Connect to fallback path.</div>';
    }

    // ——— Integration Inspector Forms ———
    if(node.type === 'intg_sheets') {
        html += select('conf-action', 'Action', d.action, ['append_row','read_row','update_row','delete_row']);
        html += field('input', 'conf-spreadsheet_id', 'Spreadsheet ID', d.spreadsheet_id, 'Enter Google Sheet ID');
        html += field('input', 'conf-sheet_name', 'Sheet Name', d.sheet_name, 'Sheet1');
        html += field('textarea', 'conf-values', 'Row Values (comma separated)', d.values, '{{name}},{{email}},{{phone}}', 2);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'sheets_result');
        html += '<div class="form-hint">Use {{variable}} for dynamic values. Comma separates columns.</div>';
    }
    if(node.type === 'intg_analytics') {
        html += field('input', 'conf-tracking_id', 'Tracking ID', d.tracking_id, 'G-XXXXXXXXXX');
        html += field('input', 'conf-event_name', 'Event Name', d.event_name, 'bot_event');
        html += field('textarea', 'conf-event_params', 'Event Parameters (JSON)', d.event_params, '{"category":"bot"}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'analytics_result');
    }
    if(node.type === 'intg_http') {
        html += field('input', 'conf-url', 'URL', d.url, 'https://api.example.com/endpoint');
        html += select('conf-method', 'Method', d.method, ['GET','POST','PUT','PATCH','DELETE']);
        html += field('textarea', 'conf-headers', 'Headers (JSON)', d.headers, '{"Authorization":"Bearer ..."}', 3);
        html += field('textarea', 'conf-body', 'Body (JSON)', d.body, '{}', 4);
        html += field('input', 'conf-timeout', 'Timeout (seconds)', d.timeout, '30');
        html += field('input', 'conf-variable', 'Save Response To', d.variable, 'http_response');
        html += '<div class="form-hint">Full HTTP request. Use {{variable}} in URL, headers, and body.</div>';
    }
    if(node.type === 'intg_email') {
        html += field('input', 'conf-to', 'To Email', d.to, 'user@example.com');
        html += field('input', 'conf-subject', 'Subject', d.subject, 'New bot submission');
        html += field('textarea', 'conf-body_text', 'Email Body', d.body_text, 'Name: {{name}}\nEmail: {{email}}', 4);
        html += field('input', 'conf-from_name', 'From Name', d.from_name, 'Bot');
        html += field('input', 'conf-smtp_host', 'SMTP Host', d.smtp_host, 'smtp.gmail.com');
        html += field('input', 'conf-smtp_port', 'SMTP Port', d.smtp_port, '587');
        html += field('input', 'conf-smtp_user', 'SMTP User', d.smtp_user, '');
        html += field('input', 'conf-smtp_pass', 'SMTP Password', d.smtp_pass, '');
        html += field('input', 'conf-variable', 'Save Status To', d.variable, 'email_status');
    }
    if(node.type === 'intg_zapier') {
        html += field('input', 'conf-webhook_url', 'Zapier Webhook URL', d.webhook_url, 'https://hooks.zapier.com/...');
        html += field('textarea', 'conf-payload', 'Payload (JSON)', d.payload, '{"name":"{{name}}"}', 4);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'zapier_result');
        html += '<div class="form-hint">Triggers a Zapier Zap via webhook.</div>';
    }
    if(node.type === 'intg_make') {
        html += field('input', 'conf-webhook_url', 'Make Webhook URL', d.webhook_url, 'https://hook.eu1.make.com/...');
        html += field('textarea', 'conf-payload', 'Payload (JSON)', d.payload, '{"name":"{{name}}"}', 4);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'make_result');
        html += '<div class="form-hint">Triggers a Make.com scenario via webhook.</div>';
    }
    if(node.type === 'intg_pabbly') {
        html += field('input', 'conf-webhook_url', 'Pabbly Webhook URL', d.webhook_url, 'https://connect.pabbly.com/...');
        html += field('textarea', 'conf-payload', 'Payload (JSON)', d.payload, '{"name":"{{name}}"}', 4);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'pabbly_result');
        html += '<div class="form-hint">Triggers a Pabbly Connect workflow.</div>';
    }
    if(node.type === 'intg_chatwoot') {
        html += field('input', 'conf-api_url', 'Chatwoot API URL', d.api_url, 'https://app.chatwoot.com/api/v1');
        html += field('input', 'conf-api_token', 'API Token', d.api_token, '');
        html += field('input', 'conf-account_id', 'Account ID', d.account_id, '');
        html += select('conf-action', 'Action', d.action, ['create_contact','create_conversation','send_message','assign_agent']);
        html += field('textarea', 'conf-payload', 'Payload (JSON)', d.payload, '{}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'chatwoot_result');
    }
    if(node.type === 'intg_pixel') {
        html += field('input', 'conf-pixel_id', 'Facebook Pixel ID', d.pixel_id, '');
        html += field('input', 'conf-event_name', 'Event Name', d.event_name, 'Lead');
        html += field('textarea', 'conf-event_params', 'Event Params (JSON)', d.event_params, '{"value":"1","currency":"USD"}', 3);
        html += field('input', 'conf-access_token', 'Access Token', d.access_token, '');
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'pixel_result');
        html += '<div class="form-hint">Fires a Meta Pixel conversion event via server-side API.</div>';
    }
    if(node.type === 'intg_openai') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, 'sk-...');
        html += select('conf-model', 'Model', d.model, ['gpt-4o','gpt-4o-mini','gpt-4-turbo','gpt-3.5-turbo','o1-mini']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, 'You are a helpful assistant.', 3);
        html += field('textarea', 'conf-prompt', 'Prompt / User Message', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'openai_reply');
    }
    if(node.type === 'ai_appointment_assistant') {
        html += '<div class="insp-alert info"><i class="fas fa-calendar-check" style="color:#8b5cf6;"></i> Conversa con el cliente, extrae datos y avanza a Google Calendar cuando la cita esta lista.</div>';
        html += field('input', 'conf-api_key', 'OpenAI API Key (opcional)', d.api_key, 'Usa OPENAI_API_KEY si esta vacio');
        html += select('conf-model', 'Modelo', d.model, ['gpt-4o-mini','gpt-4o','gpt-4.1-mini','gpt-4.1']);
        html += field('input', 'conf-business_name', 'Nombre del negocio', d.business_name, 'Peluqueria Z1');
        html += field('textarea', 'conf-service_context', 'Contexto del servicio', d.service_context, 'Servicios, horarios, reglas y tono del negocio', 4);
        html += field('input', 'conf-timezone', 'Zona horaria', d.timezone, 'America/Lima');
        html += field('input', 'conf-duration', 'Duracion (min)', d.duration, '30');
        html += field('textarea', 'conf-welcome_message', 'Mensaje inicial', d.welcome_message, 'Hola, soy el asistente de citas...', 3);
        html += field('textarea', 'conf-fallback_message', 'Mensaje si OpenAI falla', d.fallback_message, 'No pude procesar tu solicitud...', 3);
        html += '<div class="form-hint">Variables que se enviaran al bloque Google Calendar:</div>';
        html += field('input', 'conf-name_variable', 'Variable nombre', d.name_variable, 'nombre');
        html += field('input', 'conf-phone_variable', 'Variable telefono', d.phone_variable, 'telefono');
        html += field('input', 'conf-date_variable', 'Variable fecha', d.date_variable, 'fecha');
        html += field('input', 'conf-time_variable', 'Variable hora', d.time_variable, 'hora');
        html += field('input', 'conf-reason_variable', 'Variable motivo', d.reason_variable, 'motivo');
        html += field('input', 'conf-ready_variable', 'Variable listo', d.ready_variable, 'ready_to_book');
        html += field('input', 'conf-reply_variable', 'Guardar respuesta IA en', d.reply_variable, 'ai_cita_respuesta');
    }
    if(node.type === 'intg_calcom') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, 'cal_live_...');
        html += field('input', 'conf-event_type_id', 'Event Type ID', d.event_type_id, '');
        html += select('conf-action', 'Action', d.action, ['get_availability','create_booking','cancel_booking']);
        html += field('input', 'conf-date', 'Date (for availability)', d.date, '{{date}}');
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'calcom_result');
    }
    if(node.type === 'intg_google_calendar') {
        html += '<div class="insp-alert info"><i class="fab fa-google" style="color:#1a73e8;"></i> Usa la disponibilidad configurada en <b>Citas de IA</b>. Si Google no esta conectado, agenda localmente.</div>';
        html += select('conf-action', 'Accion', d.action, ['check_availability','create_event','cancel_event','reschedule_event']);
        html += field('input', 'conf-client_name', 'Nombre del cliente', d.client_name, '{{nombre}}');
        html += field('input', 'conf-client_phone', 'Telefono', d.client_phone, '{{telefono}}');
        html += field('input', 'conf-date', 'Fecha', d.date, '{{fecha}}');
        html += field('input', 'conf-time', 'Hora', d.time, '{{hora}}');
        html += field('input', 'conf-reason', 'Motivo', d.reason, '{{motivo}}');
        html += field('input', 'conf-duration', 'Duracion (min)', d.duration, '30');
        html += field('input', 'conf-appointment_id', 'ID de cita (cancelar/reprogramar)', d.appointment_id, '{{appointment_id}}');
        html += field('textarea', 'conf-confirmation_message', 'Mensaje de confirmacion', d.confirmation_message, 'Listo, tu cita fue agendada...', 3);
        html += field('input', 'conf-alternatives_variable', 'Variable de horarios alternativos', d.alternatives_variable, 'horarios_alternativos');
        html += field('input', 'conf-variable', 'Guardar resultado en', d.variable, 'resultado_calendar');
        html += '<div class="form-hint">Variables guardadas: resultado, resultado_status, resultado_id, resultado_alternativas.</div>';
    }
    if(node.type === 'intg_chatnode') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += field('input', 'conf-bot_id', 'ChatNode Bot ID', d.bot_id, '');
        html += field('textarea', 'conf-query', 'Query', d.query, '{{last_message}}', 2);
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'chatnode_reply');
    }
    if(node.type === 'intg_qrcode') {
        html += field('input', 'conf-data', 'QR Data', d.data, '{{website}}');
        html += field('input', 'conf-size', 'Size (px)', d.size, '300');
        html += select('conf-format', 'Format', d.format, ['png','svg','jpg']);
        html += field('input', 'conf-variable', 'Save URL To', d.variable, 'qr_url');
        html += '<div class="form-hint">Generates a QR code image URL from data.</div>';
    }
    if(node.type === 'intg_dify') {
        html += field('input', 'conf-api_url', 'Dify API URL', d.api_url, 'https://api.dify.ai/v1');
        html += field('input', 'conf-api_key', 'API Key', d.api_key, 'app-...');
        html += field('textarea', 'conf-query', 'Query', d.query, '{{last_message}}', 2);
        html += field('input', 'conf-conversation_id', 'Conversation ID (optional)', d.conversation_id, '');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'dify_reply');
    }
    if(node.type === 'intg_mistral') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += select('conf-model', 'Model', d.model, ['mistral-large-latest','mistral-medium','mistral-small-latest','open-mistral-nemo']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'mistral_reply');
    }
    if(node.type === 'intg_elevenlabs') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += field('input', 'conf-voice_id', 'Voice ID', d.voice_id, '');
        html += field('textarea', 'conf-text', 'Text to Speak', d.text, '{{ai_reply}}', 3);
        html += select('conf-model_id', 'Model', d.model_id, ['eleven_multilingual_v2','eleven_turbo_v2_5','eleven_monolingual_v1']);
        html += field('input', 'conf-variable', 'Save Audio URL To', d.variable, 'audio_url');
        html += '<div class="form-hint">Converts text to speech. Audio URL saved to variable.</div>';
    }
    if(node.type === 'intg_anthropic') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, 'sk-ant-...');
        html += select('conf-model', 'Model', d.model, ['claude-3-5-sonnet-20241022','claude-3-5-haiku-20241022','claude-3-opus-20240229']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '1024');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'claude_reply');
    }
    if(node.type === 'intg_together') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += select('conf-model', 'Model', d.model, ['meta-llama/Llama-3-70b-chat-hf','meta-llama/Llama-3-8b-chat-hf','mistralai/Mixtral-8x7B-v0.1','Qwen/Qwen2-72B-Instruct']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'together_reply');
    }
    if(node.type === 'intg_openrouter') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += select('conf-model', 'Model', d.model, ['openai/gpt-4o-mini','openai/gpt-4o','anthropic/claude-3.5-sonnet','google/gemini-pro','meta-llama/llama-3.1-70b-instruct']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'openrouter_reply');
        html += '<div class="form-hint">Routes to 100+ AI models via OpenRouter API.</div>';
    }
    if(node.type === 'intg_nocodb') {
        html += field('input', 'conf-api_url', 'NocoDB URL', d.api_url, 'https://app.nocodb.com/api/v1');
        html += field('input', 'conf-api_token', 'API Token', d.api_token, '');
        html += field('input', 'conf-table_id', 'Table ID', d.table_id, '');
        html += select('conf-action', 'Action', d.action, ['list','read','create','update','delete']);
        html += field('textarea', 'conf-data', 'Data (JSON)', d.data, '{}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'nocodb_result');
    }
    if(node.type === 'intg_segment') {
        html += field('input', 'conf-write_key', 'Write Key', d.write_key, '');
        html += field('input', 'conf-event_name', 'Event Name', d.event_name, 'Bot Interaction');
        html += field('input', 'conf-user_id', 'User ID', d.user_id, '{{phone}}');
        html += field('textarea', 'conf-properties', 'Properties (JSON)', d.properties, '{"source":"bot"}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'segment_result');
    }
    if(node.type === 'intg_groq') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, 'gsk_...');
        html += select('conf-model', 'Model', d.model, ['llama-3.1-70b-versatile','llama-3.1-8b-instant','mixtral-8x7b-32768','gemma2-9b-it']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'groq_reply');
        html += '<div class="form-hint">Ultra-fast LLM inference via Groq.</div>';
    }
    if(node.type === 'intg_zendesk') {
        html += field('input', 'conf-subdomain', 'Subdomain', d.subdomain, 'yourcompany');
        html += field('input', 'conf-email', 'Admin Email', d.email, 'admin@example.com');
        html += field('input', 'conf-api_token', 'API Token', d.api_token, '');
        html += select('conf-action', 'Action', d.action, ['create_ticket','update_ticket','add_comment','search_tickets']);
        html += field('input', 'conf-subject', 'Subject', d.subject, 'Support: {{name}}');
        html += field('textarea', 'conf-body_text', 'Body / Description', d.body_text, '{{last_message}}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'zendesk_result');
    }
    if(node.type === 'intg_posthog') {
        html += field('input', 'conf-api_key', 'Project API Key', d.api_key, 'phc_...');
        html += field('input', 'conf-host', 'Host', d.host, 'https://app.posthog.com');
        html += field('input', 'conf-event_name', 'Event Name', d.event_name, 'bot_event');
        html += field('input', 'conf-distinct_id', 'Distinct ID', d.distinct_id, '{{phone}}');
        html += field('textarea', 'conf-properties', 'Properties (JSON)', d.properties, '{}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'posthog_result');
    }
    if(node.type === 'intg_perplexity') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, 'pplx-...');
        html += select('conf-model', 'Model', d.model, ['llama-3.1-sonar-small-128k-online','llama-3.1-sonar-large-128k-online','llama-3.1-sonar-huge-128k-online']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'perplexity_reply');
        html += '<div class="form-hint">Internet-connected AI search with real-time data.</div>';
    }
    if(node.type === 'intg_deepseek') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += select('conf-model', 'Model', d.model, ['deepseek-chat','deepseek-reasoner']);
        html += field('textarea', 'conf-system_prompt', 'System Prompt', d.system_prompt, '', 2);
        html += field('textarea', 'conf-prompt', 'Prompt', d.prompt, '{{last_message}}', 3);
        html += field('input', 'conf-temperature', 'Temperature', d.temperature, '0.7');
        html += field('input', 'conf-max_tokens', 'Max Tokens', d.max_tokens, '500');
        html += field('input', 'conf-variable', 'Save Reply To', d.variable, 'deepseek_reply');
    }
    if(node.type === 'intg_blink') {
        html += field('input', 'conf-api_key', 'API Key', d.api_key, '');
        html += select('conf-action', 'Action', d.action, ['send_notification','create_task','update_status']);
        html += field('textarea', 'conf-payload', 'Payload (JSON)', d.payload, '{}', 3);
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'blink_result');
    }
    if(node.type === 'intg_gmail') {
        html += field('input', 'conf-to', 'To Email', d.to, 'user@gmail.com');
        html += field('input', 'conf-subject', 'Subject', d.subject, 'Bot notification');
        html += field('textarea', 'conf-body_text', 'Email Body', d.body_text, 'Hello {{name}},\n\nYour details...', 4);
        html += field('input', 'conf-from_name', 'From Name', d.from_name, 'Bot');
        html += field('input', 'conf-oauth_token', 'OAuth Token', d.oauth_token, '');
        html += field('input', 'conf-variable', 'Save Status To', d.variable, 'gmail_status');
        html += '<div class="form-hint"><span class="intg-beta" style="font-size:9px;">Beta</span> Gmail integration uses OAuth2. Configure in Settings.</div>';
    }
    if(node.type === 'intg_woocommerce') {
        html += '<div class="insp-alert info"><i class="fab fa-wordpress" style="color:#96588a;"></i> Connects to your WooCommerce store. Configure API keys in <b>WooCommerce Integration</b> settings.</div>';
        html += select('conf-woo_action', 'Action', d.woo_action, ['get_order','search_products','get_categories']);
        html += '<div id="woo-order-fields"' + (d.woo_action !== 'get_order' && d.woo_action ? ' style="display:none;"' : '') + '>';
        html += field('input', 'conf-order_id', 'Order ID', d.order_id, '{{order_id}}');
        html += '<div class="form-hint">Use {{variable}} to pass order ID from user input. Only numeric values are accepted.</div>';
        html += '</div>';
        html += '<div id="woo-search-fields"' + (d.woo_action !== 'search_products' ? ' style="display:none;"' : '') + '>';
        html += field('input', 'conf-search_query', 'Search Query', d.search_query, '{{search_query}}');
        html += '</div>';
        html += field('input', 'conf-variable', 'Save Result To', d.variable, 'woo_result');
        html += '<div class="form-hint"><b>Order lookup</b> saves: woo_result, woo_result_status, woo_result_total, woo_result_error<br><b>Search</b> saves: woo_result, woo_result_count</div>';
    }

    // Actions
    html += '<hr class="form-divider">';
    html += `<button class="btn-duplicate-node" onclick="duplicateNode('${id}')"><i class="fas fa-copy"></i> Duplicate</button>`;
    if(node.type !== 'start') {
        html += `<button class="btn-delete-node" onclick="deleteNode('${id}')"><i class="fas fa-trash-alt"></i> Delete Node</button>`;
    }

    inspectorForm.innerHTML = html;

    // Bind all conf- fields (text/textarea/select)
    inspectorForm.querySelectorAll('[id^="conf-"]').forEach(el => {
        const key = el.id.replace('conf-', '');
        if(el.type === 'checkbox' && el.dataset.bool) {
            // Toggle switches: save as 'true'/'false' strings
            el.addEventListener('change', () => {
                BB.nodes[id].config[key] = el.checked ? 'true' : 'false';
                updateNodePreview(id);
                markDirty();
                triggerAutoSave();
            });
        } else {
            el.addEventListener('input', () => {
                BB.nodes[id].config[key] = el.value;
                updateNodePreview(id);
                markDirty();
                triggerAutoSave();
            });
        }
    });

    // ═══ Initialize dynamic builders after DOM set ═══
    setTimeout(() => {
        if(node.type === 'buttons') dynBtnInit(id);
        if(node.type === 'pic_choice') dynPicInit(id);
        if(node.type === 'cards') dynCardInit(id);
        if(node.type === 'rating') dynRatingPreview(id);
        if(node.type === 'file_upload') dynFileTypeInit(id);
        if(node.type === 'intg_woocommerce') {
            var actionSel = document.getElementById('conf-woo_action');
            if(actionSel) {
                actionSel.addEventListener('change', function() {
                    var orderFields = document.getElementById('woo-order-fields');
                    var searchFields = document.getElementById('woo-search-fields');
                    if(orderFields) orderFields.style.display = this.value === 'get_order' ? '' : 'none';
                    if(searchFields) searchFields.style.display = this.value === 'search_products' ? '' : 'none';
                });
            }
        }
    }, 0);
}

function field(tag, elId, label, value, placeholder, rows) {
    value = value != null ? value : '';
    if(tag === 'textarea') {
        return `<div class="form-group"><label>${label}</label><textarea class="form-control" id="${elId}" rows="${rows||3}" placeholder="${placeholder||''}">${escHtml(String(value))}</textarea></div>`;
    }
    return `<div class="form-group"><label>${label}</label><input class="form-control" id="${elId}" value="${escHtml(String(value))}" placeholder="${placeholder||''}"></div>`;
}

function select(elId, label, value, options) {
    let opts = options.map(o => `<option value="${o}" ${value==o?'selected':''}>${o}</option>`).join('');
    return `<div class="form-group"><label>${label}</label><select class="form-control" id="${elId}">${opts}</select></div>`;
}

function selectCustom(elId, label, value, options) {
    let opts = '<option value="">-- Select --</option>' + options.map(o => {
        const [val, txt] = o.split('|');
        return `<option value="${val}" ${value==val?'selected':''}>${txt||val}</option>`;
    }).join('');
    return `<div class="form-group"><label>${label}</label><select class="form-control" id="${elId}">${opts}</select></div>`;
}

// ===================== VARIABLE SYSTEM =====================

/**
 * Collect all available variables from other blocks in the flow
 */
function collectVariables(currentId) {
    const vars = [];
    const seen = new Set();
    // System vars
    const sysVars = ['phone','last_message','timestamp'];
    sysVars.forEach(v => {
        vars.push({name: v, source: 'System', icon: 'fas fa-cog'});
        seen.add(v);
    });
    // Scan all nodes for variables
    Object.values(BB.nodes).forEach(n => {
        if(n.id === currentId) return;
        const c = n.config || {};
        const def = NODE_DEFS[n.type] || {};
        if(c.variable && !seen.has(c.variable)) {
            seen.add(c.variable);
            vars.push({
                name: c.variable,
                source: def.label || n.type,
                icon: def.icon ? def.icon.split(' ')[1] || 'fa-cube' : 'fa-cube'
            });
        }
    });
    return vars;
}

/**
 * Build Typebot-style inspector for all input types
 */
function buildInputInspector(node, id, d) {
    let h = '';
    const typeLabels = {
        input_text: 'Text', input_number: 'Number', input_email: 'Email',
        input_website: 'URL', input_date: 'Date', input_time: 'Time', input_phone: 'Phone'
    };
    const typeName = typeLabels[node.type] || 'Input';

    h += `<div class="tb-toggle-row">
        <span class="tb-toggle-label"><i class="fas fa-asterisk" style="color:#ef4444"></i> Requerido</span>
        <label class="tb-toggle"><input type="checkbox" id="conf-required" data-bool="true" ${(d.required||'true')==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
    </div>`;

    if(node.type === 'input_text') {
        h += `<div class="tb-toggle-row">
            <span class="tb-toggle-label"><i class="fas fa-align-left"></i> Texto largo</span>
            <label class="tb-toggle"><input type="checkbox" id="conf-long_text" data-bool="true" ${d.long_text==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
        </div>`;
    }

    if(['input_text','input_number','input_email','input_website','input_phone'].includes(node.type)) {
        h += `<div class="form-group">
            <label>Marcador de posición:</label>
            <div class="form-control-with-var">
                <input class="form-control" id="conf-placeholder" value="${escHtml(d.placeholder||'Type your answer...')}" placeholder="Type your answer...">
                <button class="form-control-var-btn" onclick="insertVarIntoField('conf-placeholder')" title="Insert variable"><i class="fas fa-code"></i></button>
            </div>
        </div>`;
    }

    h += `<div class="form-group">
        <label>Etiqueta del botón:</label>
        <div class="form-control-with-var">
            <input class="form-control" id="conf-button_label" value="${escHtml(d.button_label||'Send')}" placeholder="Send">
            <button class="form-control-var-btn" onclick="insertVarIntoField('conf-button_label')" title="Insert variable"><i class="fas fa-code"></i></button>
        </div>
    </div>`;

    // Input mode (for applicable types)
    if(['input_text','input_number','input_email','input_website','input_phone'].includes(node.type)) {
        const modes = node.type === 'input_number' ? ['numeric','decimal','text'] :
                      node.type === 'input_email' ? ['email','text'] :
                      node.type === 'input_website' ? ['url','text'] :
                      node.type === 'input_phone' ? ['tel','numeric','text'] :
                      ['text','numeric','email','url','tel'];
        h += select('conf-input_mode', 'Modo de entrada', d.input_mode || modes[0], modes);
    }

    // ═══ Type-Specific Validation Fields ═══
    if(node.type === 'input_text') {
        h += '<hr class="insp-sep">';
        h += '<div class="form-section-title" style="font-size:11px;color:#64748b;margin:8px 0 4px;"><i class="fas fa-shield-alt"></i> Reglas de Validación</div>';
        h += '<div class="form-row">';
        h += field('input', 'conf-min_length', 'Longitud mínima', d.min_length, '');
        h += field('input', 'conf-max_length', 'Longitud máxima', d.max_length, '');
        h += '</div>';
        h += field('input', 'conf-regex', 'Patrón Regex', d.regex, '^[A-Za-z ]+$');
        h += field('input', 'conf-regex_error', 'Mensaje de error Regex', d.regex_error || 'El formato de entrada no coincide con el esperado.', 'Error personalizado...');
    }

    if(node.type === 'input_number') {
        h += '<div class="form-row">';
        h += field('input', 'conf-min', 'Valor mínimo', d.min, '');
        h += field('input', 'conf-max', 'Valor máximo', d.max, '');
        h += '</div>';
        h += field('input', 'conf-step', 'Paso', d.step, '1');
    }

    if(node.type === 'input_date') {
        h += select('conf-format', 'Formato de fecha', d.format || 'YYYY-MM-DD', ['YYYY-MM-DD','DD/MM/YYYY','MM/DD/YYYY','DD-MM-YYYY']);
        h += '<div class="form-row">';
        h += field('input', 'conf-min_date', 'Fecha mínima', d.min_date, 'YYYY-MM-DD');
        h += field('input', 'conf-max_date', 'Fecha máxima', d.max_date, 'YYYY-MM-DD');
        h += '</div>';
    }
    if(node.type === 'input_time') {
        h += select('conf-format', 'Formato de hora', d.format || 'HH:mm', ['HH:mm','hh:mm A','HH:mm:ss']);
        h += '<div class="form-row">';
        h += field('input', 'conf-min_time', 'Hora mínima', d.min_time, '09:00');
        h += field('input', 'conf-max_time', 'Hora máxima', d.max_time, '18:00');
        h += '</div>';
    }
    if(node.type === 'input_phone') {
        h += field('input', 'conf-country_code', 'Código de país por defecto', d.country_code, '+91');
    }

    // ═══ Toggles ═══
    h += '<hr class="insp-sep">';
    h += `<div class="tb-toggle-row">
        <span class="tb-toggle-label"><i class="fas fa-microphone"></i> Permitir clip de audio</span>
        <label class="tb-toggle"><input type="checkbox" id="conf-allow_audio" data-bool="true" ${d.allow_audio==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
    </div>`;
    h += `<div class="tb-toggle-row">
        <span class="tb-toggle-label"><i class="fas fa-paperclip"></i> Permitir adjuntos</span>
        <label class="tb-toggle"><input type="checkbox" id="conf-allow_attachments" data-bool="true" ${d.allow_attachments==='true'?'checked':''}><span class="tb-toggle-track"></span></label>
    </div>`;

    // Save answer to variable
    h += '<hr class="insp-sep">';
    h += varFieldWithPicker('conf-variable', 'Guardar la respuesta en una variable:', d.variable || '', id);

    // Retry / Validation message
    h += '<hr class="insp-sep">';
    h += field('textarea', 'conf-retry_message', 'Mensaje de reintento (entrada inválida)', d.retry_message || '', 'Por favor ingresa una respuesta válida.', 2);
    h += `<div class="form-hint"><i class="fas fa-info-circle"></i> Enviado cuando la validación falla.</div>`;

    return h;
}

// ===================== DYNAMIC INPUT BUILDERS =====================

let _dynNodeId = null; // track current node ID for dynamic builders

// --- BUTTONS Dynamic Builder ---
function dynBtnInit(nodeId) {
    _dynNodeId = nodeId;
    const optStr = BB.nodes[nodeId].config.options || '';
    const items = optStr.split(',').map(s => s.trim()).filter(Boolean);
    const list = document.getElementById('dyn-btn-list');
    if(!list) return;
    list.innerHTML = '';
    items.forEach((label, i) => _dynBtnRow(list, label, i));
    if(items.length === 0) { dynBtnAdd(); }
}
function _dynBtnRow(container, label, idx) {
    const row = document.createElement('div');
    row.className = 'dyn-item-row';
    row.style.cssText = 'display:flex;gap:6px;align-items:center;margin-bottom:6px;';
    row.innerHTML = `<span style="color:#94a3b8;font-size:11px;width:18px;text-align:center;">${idx+1}</span>
        <input class="form-control dyn-btn-inp" value="${escHtml(label)}" placeholder="Button label" style="flex:1;">
        <button type="button" class="dyn-item-del" onclick="this.parentElement.remove();dynBtnSync()" title="Remove" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:14px;padding:2px 4px;"><i class="fas fa-times"></i></button>`;
    row.querySelector('.dyn-btn-inp').addEventListener('input', () => dynBtnSync());
    container.appendChild(row);
}
window.dynBtnAdd = function() {
    const list = document.getElementById('dyn-btn-list');
    if(!list) return;
    const count = list.querySelectorAll('.dyn-item-row').length;
    if(count >= 3) { showToast('WhatsApp allows max 3 buttons', 'error'); return; }
    _dynBtnRow(list, '', count);
    list.lastElementChild.querySelector('input').focus();
    dynBtnSync();
};
function dynBtnSync() {
    if(!_dynNodeId) return;
    const inputs = document.querySelectorAll('#dyn-btn-list .dyn-btn-inp');
    const vals = Array.from(inputs).map(i => i.value.trim()).filter(Boolean);
    const optsEl = document.getElementById('conf-options');
    const str = vals.join(', ');
    if(optsEl) optsEl.value = str;
    BB.nodes[_dynNodeId].config.options = str;
    updateNodePreview(_dynNodeId); markDirty(); triggerAutoSave();
    // Re-number
    document.querySelectorAll('#dyn-btn-list .dyn-item-row').forEach((r,i) => { r.querySelector('span').textContent = i+1; });
    // Rebuild output handles for this button node
    rebuildButtonHandles(_dynNodeId);
}

// --- PIC CHOICE Dynamic Builder ---
function dynPicInit(nodeId) {
    _dynNodeId = nodeId;
    const raw = BB.nodes[nodeId].config.choices || '';
    const items = raw.split(',').map(s => s.trim()).filter(Boolean);
    const list = document.getElementById('dyn-pic-list');
    if(!list) return;
    list.innerHTML = '';
    items.forEach((item, i) => {
        const [label, img] = item.split('|').map(s => (s||'').trim());
        _dynPicRow(list, label, img, i);
    });
    if(items.length === 0) { dynPicAdd(); }
}
function _dynPicRow(container, label, img, idx) {
    const row = document.createElement('div');
    row.className = 'dyn-item-row';
    row.style.cssText = 'display:flex;gap:6px;align-items:center;margin-bottom:8px;padding:8px;background:rgba(148,163,184,0.08);border-radius:8px;';
    row.innerHTML = `<div style="flex:1;display:flex;flex-direction:column;gap:4px;">
        <input class="form-control dyn-pic-label" value="${escHtml(label||'')}" placeholder="Label" style="font-size:12px;">
        <input class="form-control dyn-pic-img" value="${escHtml(img||'')}" placeholder="Image URL" style="font-size:11px;color:#64748b;">
    </div>
    <button type="button" class="dyn-item-del" onclick="this.parentElement.remove();dynPicSync()" title="Remove" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:14px;padding:2px 4px;"><i class="fas fa-times"></i></button>`;
    row.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => dynPicSync()));
    container.appendChild(row);
}
window.dynPicAdd = function() {
    const list = document.getElementById('dyn-pic-list');
    if(!list) return;
    const count = list.querySelectorAll('.dyn-item-row').length;
    _dynPicRow(list, '', '', count);
    list.lastElementChild.querySelector('input').focus();
    dynPicSync();
};
function dynPicSync() {
    if(!_dynNodeId) return;
    const rows = document.querySelectorAll('#dyn-pic-list .dyn-item-row');
    const vals = Array.from(rows).map(r => {
        const label = r.querySelector('.dyn-pic-label').value.trim();
        const img = r.querySelector('.dyn-pic-img').value.trim();
        return label ? (label + (img ? '|' + img : '')) : '';
    }).filter(Boolean);
    const str = vals.join(',');
    const el = document.getElementById('conf-choices');
    if(el) el.value = str;
    BB.nodes[_dynNodeId].config.choices = str;
    updateNodePreview(_dynNodeId); markDirty(); triggerAutoSave();
}

// --- CARDS Dynamic Builder ---
function dynCardInit(nodeId) {
    _dynNodeId = nodeId;
    const raw = BB.nodes[nodeId].config.cards_data || '';
    const lines = raw.split('\n').filter(Boolean);
    const list = document.getElementById('dyn-cards-list');
    if(!list) return;
    list.innerHTML = '';
    lines.forEach((line, i) => {
        const parts = line.split('|').map(s => (s||'').trim());
        _dynCardRow(list, parts[0]||'', parts[1]||'', parts[2]||'', parts[3]||'', i);
    });
    if(lines.length === 0) { dynCardAdd(); }
}
function _dynCardRow(container, title, desc, img, btn, idx) {
    const row = document.createElement('div');
    row.className = 'dyn-item-row';
    row.style.cssText = 'margin-bottom:10px;padding:10px;background:rgba(148,163,184,0.08);border-radius:10px;position:relative;';
    row.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <span style="font-size:11px;font-weight:600;color:#64748b;">Card ${idx+1}</span>
        <button type="button" class="dyn-item-del" onclick="this.closest('.dyn-item-row').remove();dynCardSync()" title="Remove" style="background:none;border:none;color:#ef4444;cursor:pointer;font-size:13px;"><i class="fas fa-times"></i></button>
    </div>
    <input class="form-control dyn-card-title" value="${escHtml(title)}" placeholder="Title" style="margin-bottom:4px;font-size:12px;">
    <input class="form-control dyn-card-desc" value="${escHtml(desc)}" placeholder="Description" style="margin-bottom:4px;font-size:11px;">
    <input class="form-control dyn-card-img" value="${escHtml(img)}" placeholder="Image URL" style="margin-bottom:4px;font-size:11px;color:#64748b;">
    <input class="form-control dyn-card-btn" value="${escHtml(btn)}" placeholder="Button text" style="font-size:11px;">`;
    row.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => dynCardSync()));
    container.appendChild(row);
}
window.dynCardAdd = function() {
    const list = document.getElementById('dyn-cards-list');
    if(!list) return;
    const count = list.querySelectorAll('.dyn-item-row').length;
    _dynCardRow(list, '', '', '', '', count);
    list.lastElementChild.querySelector('.dyn-card-title').focus();
    dynCardSync();
};
function dynCardSync() {
    if(!_dynNodeId) return;
    const rows = document.querySelectorAll('#dyn-cards-list .dyn-item-row');
    const lines = Array.from(rows).map(r => {
        const t = r.querySelector('.dyn-card-title').value.trim();
        const d = r.querySelector('.dyn-card-desc').value.trim();
        const img = r.querySelector('.dyn-card-img').value.trim();
        const btn = r.querySelector('.dyn-card-btn').value.trim();
        return t ? [t, d, img, btn].join('|') : '';
    }).filter(Boolean);
    const str = lines.join('\n');
    const el = document.getElementById('conf-cards_data');
    if(el) el.value = str;
    BB.nodes[_dynNodeId].config.cards_data = str;
    updateNodePreview(_dynNodeId); markDirty(); triggerAutoSave();
    // Re-number
    document.querySelectorAll('#dyn-cards-list .dyn-item-row').forEach((r,i) => {
        const label = r.querySelector('span');
        if(label) label.textContent = 'Card ' + (i+1);
    });
}

// --- RATING Preview ---
function dynRatingPreview(nodeId) {
    _dynNodeId = nodeId;
    const wrap = document.getElementById('rating-preview-wrap');
    if(!wrap) return;
    const d = BB.nodes[nodeId].config;
    const max = parseInt(d.max_stars) || 5;
    const style = d.style || 'stars';
    const icons = { stars: '★', numbers: '#', emojis: '😃', thumbs: '👍' };
    wrap.innerHTML = '';
    for(let i = 1; i <= max; i++) {
        const span = document.createElement('span');
        span.style.cssText = 'cursor:pointer;font-size:22px;opacity:0.4;transition:opacity 0.15s;';
        span.textContent = style === 'numbers' ? i : (style === 'emojis' ? '😃' : (style === 'thumbs' ? '👍' : '★'));
        span.onmouseenter = () => { wrap.querySelectorAll('span').forEach((s,idx) => s.style.opacity = idx <= (i-1) ? '1' : '0.4'); };
        span.onmouseleave = () => { wrap.querySelectorAll('span').forEach(s => s.style.opacity = '0.4'); };
        wrap.appendChild(span);
    }
    // Update preview when max_stars or style changes
    const maxEl = document.getElementById('conf-max_stars');
    const styleEl = document.getElementById('conf-style');
    if(maxEl) maxEl.addEventListener('input', () => setTimeout(() => dynRatingPreview(nodeId), 50));
    if(styleEl) styleEl.addEventListener('change', () => setTimeout(() => dynRatingPreview(nodeId), 50));
}

// --- FILE TYPE Toggle Sync ---
function dynFileTypeInit(nodeId) {
    _dynNodeId = nodeId;
    document.querySelectorAll('.file-type-chk').forEach(chk => {
        chk.addEventListener('change', () => {
            const checked = Array.from(document.querySelectorAll('.file-type-chk:checked')).map(c => c.dataset.ft);
            const str = checked.join(',');
            const el = document.getElementById('conf-allowed_types');
            if(el) el.value = str;
            BB.nodes[nodeId].config.allowed_types = str;
            updateNodePreview(nodeId); markDirty(); triggerAutoSave();
        });
    });
}

/**
 * Variable field with picker (gear icon + dropdown)
 */
function varFieldWithPicker(elId, label, value, nodeId) {
    const vars = collectVariables(nodeId);
    let dropdownItems = '';
    if(vars.length > 0) {
        dropdownItems += '<div class="var-dropdown-header"><i class="fas fa-layer-group"></i> Available Variables</div>';
        vars.forEach(v => {
            dropdownItems += `<div class="var-dropdown-item" data-var="${v.name}" onclick="selectVariable('${elId}','${v.name}',this)">
                <span class="var-icon"><i class="fas ${v.icon.replace('fad ','').replace('fas ','')}"></i></span>
                <span class="var-name">${v.name}</span>
                <span class="var-source">${v.source}</span>
            </div>`;
        });
    } else {
        dropdownItems = '<div class="var-dropdown-empty"><i class="fas fa-inbox"></i><br>No variables defined yet.<br><small>Add input blocks to create variables.</small></div>';
    }
    dropdownItems += `<div class="var-dropdown-new" onclick="createNewVariable('${elId}')"><i class="fas fa-plus"></i> Create new variable</div>`;

    return `<div class="form-group var-picker-wrapper">
        <label>${label}</label>
        <div class="var-picker-input-row">
            <input class="form-control" id="${elId}" value="${escHtml(String(value || ''))}" placeholder="Select a variable" style="font-family:'SFMono-Regular','Consolas',monospace;font-size:12px;">
            <button class="var-picker-btn" onclick="toggleVarDropdown('${elId}')" title="Browse variables"><i class="fas fa-cog"></i></button>
        </div>
        <div class="var-dropdown" id="${elId}-dropdown">${dropdownItems}</div>
    </div>`;
}

/**
 * Hint with variable insert button
 */
function varInsertHint(targetId) {
    return `<div class="form-hint" style="display:flex;align-items:center;gap:6px;">
        <span>Use <code style="background:#f5f3ff;padding:1px 4px;border-radius:3px;color:#7c3aed;">{{variable}}</code> for dynamic values</span>
        <button class="form-control-var-btn" style="position:static;transform:none;width:auto;height:auto;padding:2px 6px;border:1px solid #e5e7eb;border-radius:4px;font-size:10px;"
            onclick="insertVarIntoField('${targetId}')">{ }</button>
    </div>`;
}

// ===================== VARIABLE PICKER ACTIONS =====================

window.toggleVarDropdown = function(elId) {
    const dd = document.getElementById(elId + '-dropdown');
    if(!dd) return;
    // Close all other dropdowns
    document.querySelectorAll('.var-dropdown.show').forEach(d => { if(d.id !== elId + '-dropdown') d.classList.remove('show'); });
    dd.classList.toggle('show');
};

window.selectVariable = function(elId, varName, itemEl) {
    const input = document.getElementById(elId);
    if(input) {
        input.value = varName;
        input.dispatchEvent(new Event('input', {bubbles: true}));
    }
    const dd = document.getElementById(elId + '-dropdown');
    if(dd) dd.classList.remove('show');
};

window.createNewVariable = function(elId) {
    const name = prompt('Enter a new variable name:', 'my_variable');
    if(name && name.trim()) {
        const input = document.getElementById(elId);
        if(input) {
            input.value = name.trim().replace(/[^a-zA-Z0-9_]/g, '_');
            input.dispatchEvent(new Event('input', {bubbles: true}));
        }
    }
    const dd = document.getElementById(elId + '-dropdown');
    if(dd) dd.classList.remove('show');
};

window.insertVarIntoField = function(fieldId) {
    const el = document.getElementById(fieldId);
    if(!el) return;
    // Get available variables
    const currentNodeId = BB.selectedNode;
    const vars = collectVariables(currentNodeId);
    if(vars.length === 0) {
        // Just insert placeholder
        insertTextAtCursor(el, '{{variable}}');
        return;
    }
    // Show quick picker
    const varNames = vars.map(v => v.name);
    const choice = prompt('Insert variable:\\n\\n' + varNames.map((v,i) => `${i+1}. ${v}`).join('\\n') + '\\n\\nEnter variable name or number:', varNames[0]);
    if(choice) {
        let varName = choice.trim();
        const idx = parseInt(varName);
        if(!isNaN(idx) && idx >= 1 && idx <= varNames.length) {
            varName = varNames[idx - 1];
        }
        insertTextAtCursor(el, `{{${varName}}}`);
    }
};

function insertTextAtCursor(el, text) {
    if(el.selectionStart !== undefined) {
        const s = el.selectionStart;
        const e = el.selectionEnd;
        el.value = el.value.substring(0, s) + text + el.value.substring(e);
        el.selectionStart = el.selectionEnd = s + text.length;
    } else {
        el.value += text;
    }
    el.dispatchEvent(new Event('input', {bubbles: true}));
    el.focus();
}

// Close dropdowns on outside click
document.addEventListener('click', function(e) {
    if(!e.target.closest('.var-picker-wrapper')) {
        document.querySelectorAll('.var-dropdown.show').forEach(d => d.classList.remove('show'));
    }
});



function updateNodePreview(id) {
    const n = BB.nodes[id];
    if(!n) return;
    const el = $(`[data-id="${id}"] .node-body`);
    if(!el) return;
    const c = n.config;
    let label = c.text || c.question || c.prompt || c.options || c.url || c.business_name || c.variable || 'Configure...';
    if(typeof label !== 'string') label = String(label);
    el.textContent = label.substring(0, 40) + (label.length > 40 ? '...' : '');
    // Rebuild button handles if this is a button-like node
    const btnLikeTypes = ['buttons','list','pic_choice','cards'];
    if(btnLikeTypes.includes(n.type)) {
        rebuildButtonHandles(id);
    }
}

window.closeInspector = function() { inspectorPanel.classList.add('hidden'); };

// ===================== DELETE / DUPLICATE =====================
window.deleteNode = function(id) {
    if(!confirm('Delete this node?')) return;
    saveSnapshot();
    const el = $(`[data-id="${id}"]`);
    if(el) el.remove();
    delete BB.nodes[id];
    BB.edges = BB.edges.filter(e => e.from !== id && e.to !== id);
    drawConnections();
    inspectorPanel.classList.add('hidden');
    if(BB.selectedNode === id) BB.selectedNode = null;
    triggerAutoSave();
};

window.duplicateNode = function(id) {
    const orig = BB.nodes[id];
    if(!orig) return;
    saveSnapshot();
    const newId = uuidv4();
    const newConfig = JSON.parse(JSON.stringify(orig.config));
    newConfig.uid = newId;
    createNode(newId, orig.type, orig.x + 40, orig.y + 40, newConfig);
    triggerAutoSave();
    showToast('Node duplicated', 'success');
};

// ===================== CONNECTIONS =====================
let connStart = null;
let dragLine = null;

function enableConnections(node) {
    node.querySelectorAll('.handle.out').forEach(h => {
        h.addEventListener('mousedown', e => {
            e.stopPropagation();
            connStart = { nodeId: node.dataset.id, handleId: h.dataset.handle };
            h.classList.add('connecting');
            // Create drag line
            dragLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            dragLine.setAttribute('class', 'drag-connection-line');
            const n = BB.nodes[node.dataset.id];
            const hx = n.x + h.offsetLeft + 6;
            const hy = n.y + h.offsetTop + 6;
            dragLine.setAttribute('x1', hx);
            dragLine.setAttribute('y1', hy);
            dragLine.setAttribute('x2', hx);
            dragLine.setAttribute('y2', hy);
            svg.appendChild(dragLine);
        });
    });
}

document.addEventListener('mousemove', e => {
    if(!connStart || !dragLine) return;
    const rect = canvasContainer.getBoundingClientRect();
    const mx = (e.clientX - rect.left - BB.panX) / BB.zoom;
    const my = (e.clientY - rect.top - BB.panY) / BB.zoom;
    dragLine.setAttribute('x2', mx);
    dragLine.setAttribute('y2', my);
});

document.addEventListener('mouseup', e => {
    if(!connStart) return;
    // Remove drag line
    if(dragLine) { dragLine.remove(); dragLine = null; }
    // Remove connecting class
    $$('.handle.connecting').forEach(h => h.classList.remove('connecting'));

    if(e.target.classList.contains('handle') && e.target.classList.contains('in')) {
        const targetEl = e.target.closest('.bot-node');
        if(targetEl && targetEl.dataset.id !== connStart.nodeId) {
            saveSnapshot();
            // Remove existing from same handle
            BB.edges = BB.edges.filter(ed => !(ed.from === connStart.nodeId && ed.handle === connStart.handleId));
            BB.edges.push({ from: connStart.nodeId, to: targetEl.dataset.id, handle: connStart.handleId });
            drawConnections();
            triggerAutoSave();
        }
    }
    connStart = null;
});

// ===================== DRAW CONNECTIONS =====================
function drawConnections() {
    svg.innerHTML = '';
    BB.edges.forEach(edge => {
        const fn = BB.nodes[edge.from], tn = BB.nodes[edge.to];
        if(!fn || !tn) return;
        const fromEl = $(`[data-id="${edge.from}"]`);
        const toEl = $(`[data-id="${edge.to}"]`);
        if(!fromEl || !toEl) return;

        let hEl = fromEl.querySelector(`.handle.out[data-handle="${edge.handle}"]`);
        if(!hEl) hEl = fromEl.querySelector('.handle.out');
        if(!hEl) return;

        const x1 = fn.x + fromEl.offsetWidth + 6;
        const y1 = fn.y + hEl.offsetTop + 6;
        const x2 = tn.x - 6;
        const y2 = tn.y + (toEl.offsetHeight / 2);

        const dx = Math.abs(x2 - x1) * 0.5;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${x1} ${y1} C ${x1+dx} ${y1}, ${x2-dx} ${y2}, ${x2} ${y2}`);
        let cls = 'connection-line';
        if(edge.handle === 'true') cls += ' true-edge';
        if(edge.handle === 'false') cls += ' false-edge';
        path.setAttribute('class', cls);

        path.addEventListener('click', () => {
            if(confirm('Delete connection?')) {
                saveSnapshot();
                BB.edges = BB.edges.filter(ed => ed !== edge);
                drawConnections();
                triggerAutoSave();
            }
        });
        svg.appendChild(path);
    });
}

// ===================== PAN & ZOOM =====================
function setupCanvasPan() {
    let panning = false, sx, sy;
    canvasContainer.addEventListener('mousedown', e => {
        if(e.button === 1 || (e.button === 0 && (e.target === canvasContainer || e.target === canvas || e.target.tagName === 'svg'))) {
            panning = true;
            sx = e.clientX; sy = e.clientY;
            canvasContainer.style.cursor = 'grabbing';
            e.preventDefault();
        }
    });
    document.addEventListener('mousemove', e => {
        if(!panning) return;
        BB.panX += e.clientX - sx;
        BB.panY += e.clientY - sy;
        sx = e.clientX; sy = e.clientY;
        updateTransform();
    });
    document.addEventListener('mouseup', () => {
        panning = false;
        canvasContainer.style.cursor = 'grab';
    });
    canvasContainer.addEventListener('wheel', e => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.05 : 0.05;
        zoomCanvas(delta);
    }, { passive: false });
}

function updateTransform() {
    canvas.style.transform = `translate(${BB.panX}px, ${BB.panY}px) scale(${BB.zoom})`;
    updateZoomDisplay();
}

window.zoomCanvas = function(d) {
    BB.zoom = Math.max(0.2, Math.min(2, BB.zoom + d));
    updateTransform();
};

window.resetCanvas = function() {
    BB.zoom = 1; BB.panX = 0; BB.panY = 0;
    updateTransform();
};

function updateZoomDisplay() {
    const el = $('#zoom-level');
    if(el) el.textContent = Math.round(BB.zoom * 100) + '%';
}

// ===================== UNDO / REDO =====================
function saveSnapshot() {
    BB.undoStack.push(JSON.stringify({ nodes: BB.nodes, edges: BB.edges }));
    if(BB.undoStack.length > 50) BB.undoStack.shift();
    BB.redoStack = [];
    updateUndoBtn();
}

window.undo = function() {
    if(BB.undoStack.length < 2) return;
    BB.redoStack.push(BB.undoStack.pop());
    const snap = JSON.parse(BB.undoStack[BB.undoStack.length - 1]);
    restoreSnapshot(snap);
    updateUndoBtn();
    triggerAutoSave();
};

window.redo = function() {
    if(!BB.redoStack.length) return;
    const snap = JSON.parse(BB.redoStack.pop());
    BB.undoStack.push(JSON.stringify(snap));
    restoreSnapshot(snap);
    updateUndoBtn();
    triggerAutoSave();
};

function restoreSnapshot(snap) {
    // Clear canvas
    $$('.bot-node').forEach(n => n.remove());
    BB.nodes = {};
    BB.edges = [];
    // Recreate
    Object.values(snap.nodes).forEach(n => {
        createNode(n.id, n.type, n.x, n.y, n.config, true);
    });
    snap.edges.forEach(e => BB.edges.push(e));
    drawConnections();
    inspectorPanel.classList.add('hidden');
}

function updateUndoBtn() {
    const u = $('#btn-undo'), r = $('#btn-redo');
    if(u) u.disabled = BB.undoStack.length < 2;
    if(r) r.disabled = !BB.redoStack.length;
}

// ===================== AUTO-SAVE =====================
function markDirty() { BB.dirty = true; }

function triggerAutoSave() {
    clearTimeout(BB.autoSaveTimer);
    const st = $('#save-status');
    if(st) { st.innerHTML = '<i class="fas fa-circle"></i> Unsaved'; st.className = 'saving'; }
    BB.autoSaveTimer = setTimeout(() => saveFlow(false), 2000);
}

window.saveFlow = function(publish) {
    const blocks = Object.values(BB.nodes).map(n => ({
        id: n.id, type: n.type, pos_x: Math.round(n.x), pos_y: Math.round(n.y), data: n.config
    }));
    const edges = BB.edges.map(e => {
        const fromNode = BB.nodes[e.from];
        const isCondition = e.handle === 'true' || e.handle === 'false';
        const isABTest = e.handle === 'variant_a' || e.handle === 'variant_b';
        const isDefault = !e.handle || e.handle === 'default';
        const btnLikeTypes = ['buttons','list','pic_choice','cards'];
        const isButtonHandle = fromNode && btnLikeTypes.includes(fromNode.type) && !isDefault;
        
        let condType = null;
        let condVal = e.handle;
        if(isCondition) condType = 'condition';
        else if(isABTest) condType = 'ab_test';
        else if(isButtonHandle) condType = 'button';
        else if(isDefault) condVal = 'default';

        return {
            id: 'edge_' + e.from.substring(0,8) + '_' + e.to.substring(0,8),
            source: e.from, target: e.to,
            data: { condition_type: condType, condition_value: condVal }
        };
    });

    const fd = new FormData();
    fd.append('bot_id', window.bsConfig.bot_id);
    fd.append('blocks', JSON.stringify(blocks));
    fd.append('edges', JSON.stringify(edges));
    if(publish) fd.append('publish', '1');
    fd.append(window.bsConfig.csrf_name, window.bsConfig.csrf_hash);

    const st = $('#save-status');
    if(st) { st.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Saving...'; st.className = 'saving'; }

    fetch(window.bsConfig.save_url, { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    .then(r => r.json())
    .then(d => {
        BB.dirty = false;
        if(st) { st.innerHTML = '<i class="fas fa-check-circle"></i> Saved'; st.className = 'saved'; }
        if(publish) showToast('Bot published!', 'success');
    })
    .catch(err => {
        console.error('Save error:', err);
        if(st) { st.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error'; st.className = 'error'; }
    });
};

window.exportFlow = function() { window.location.href = window.bsConfig.export_url; };

// ===================== KEYBOARD SHORTCUTS =====================
function setupKeyboard() {
    document.addEventListener('keydown', e => {
        // Don't trigger in inputs
        if(e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
        const meta = e.metaKey || e.ctrlKey;
        if(meta && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
        if(meta && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
        if(meta && e.key === 's') { e.preventDefault(); saveFlow(false); showToast('Saved!', 'success'); }
        if(e.key === 'Delete' || e.key === 'Backspace') {
            if(BB.selectedNode && BB.nodes[BB.selectedNode] && BB.nodes[BB.selectedNode].type !== 'start') {
                deleteNode(BB.selectedNode);
            }
        }
        if(meta && e.key === 'd') {
            e.preventDefault();
            if(BB.selectedNode) duplicateNode(BB.selectedNode);
        }
        if(e.key === 'Escape') closeInspector();
    });
}

// ===================== CONTEXT MENU =====================
function setupContextMenu() {
    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.id = 'context-menu';
    menu.innerHTML = `
        <div class="context-menu-item" data-action="duplicate"><i class="fas fa-copy"></i>Duplicate<span class="shortcut">⌘D</span></div>
        <div class="context-menu-item" data-action="inspect"><i class="fas fa-cog"></i>Configure</div>
        <div class="context-menu-divider"></div>
        <div class="context-menu-item danger" data-action="delete"><i class="fas fa-trash-alt"></i>Delete<span class="shortcut">Del</span></div>`;
    document.body.appendChild(menu);

    canvasContainer.addEventListener('contextmenu', e => {
        e.preventDefault();
        const nodeEl = e.target.closest('.bot-node');
        if(!nodeEl) { menu.classList.remove('show'); return; }
        const id = nodeEl.dataset.id;
        selectNode(id);
        menu.style.left = e.clientX + 'px';
        menu.style.top = e.clientY + 'px';
        menu.classList.add('show');
        menu.onclick = ev => {
            const item = ev.target.closest('.context-menu-item');
            if(!item) return;
            const act = item.dataset.action;
            if(act === 'duplicate') duplicateNode(id);
            if(act === 'delete') deleteNode(id);
            if(act === 'inspect') openInspector(id);
            menu.classList.remove('show');
        };
    });

    document.addEventListener('click', () => menu.classList.remove('show'));
}

// ===================== SEARCH BLOCKS =====================
window.filterBlocks = function() {
    const input = $('#block-search').value.toLowerCase();
    $$('.block-item').forEach(item => {
        item.style.display = item.textContent.toLowerCase().includes(input) ? 'flex' : 'none';
    });
    $$('.block-category').forEach(cat => {
        let next = cat.nextElementSibling, visible = false;
        while(next && !next.classList.contains('block-category')) {
            if(next.style.display !== 'none') visible = true;
            next = next.nextElementSibling;
        }
        cat.style.display = visible ? 'block' : 'none';
    });
};

// ===================== TOAST =====================
function showToast(msg, type) {
    let t = $('#bb-toast');
    if(!t) {
        t = document.createElement('div');
        t.id = 'bb-toast';
        t.className = 'bb-toast';
        document.body.appendChild(t);
    }
    t.textContent = msg;
    t.className = 'bb-toast ' + (type || 'info');
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => t.classList.remove('show'), 2500);
}
window.showToast = showToast;

// ===================== SIMULATOR =====================
let sim = { currentNode: null, context: {}, waiting: false };

window.togglePreview = function() {
    const p = $('#preview-panel');
    if(p.classList.contains('hidden')) { p.classList.remove('hidden'); startSim(); }
    else p.classList.add('hidden');
};

function startSim() {
    $('#preview-chat').innerHTML = '<div class="chat-date">Today</div>';
    sim = { currentNode: null, context: {}, waiting: false };
    const start = Object.values(BB.nodes).find(n => n.type === 'start');
    if(!start) { simMsg('⚠️ No Start block found.'); return; }
    runSim(start.id);
}
window.startSimulation = startSim;

async function runSim(nodeId) {
    const n = BB.nodes[nodeId];
    if(!n) return;
    sim.currentNode = n;
    await pause(500);

    if(n.type === 'start') { const nx = nextSim(nodeId); if(nx) runSim(nx); }
    else if(n.type === 'text') {
        simMsg(replVars(n.config.text || '', sim.context));
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'image') {
        simMsg('📷 ' + (n.config.caption || n.config.url || 'Image'));
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'video') {
        simMsg('🎬 ' + (n.config.caption || n.config.url || 'Video'));
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'audio') {
        simMsg('🎵 Audio message');
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'embed') {
        simMsg('🔗 [Embed: ' + (n.config.title || n.config.url || 'Link') + ']');
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'input_text' || n.type === 'input_email' || n.type === 'input_website' || n.type === 'input_phone') {
        simMsg(replVars(n.config.question||'', sim.context));
        sim.waiting = 'text';
    }
    else if(n.type === 'input_number') {
        simMsg(replVars(n.config.question||'', sim.context) + (n.config.min||n.config.max ? '\n📊 Range: ' + (n.config.min||'∞') + ' – ' + (n.config.max||'∞') : ''));
        sim.waiting = 'text';
    }
    else if(n.type === 'input_date') {
        simMsg(replVars(n.config.question||'', sim.context) + '\n📅 Format: ' + (n.config.format||'YYYY-MM-DD'));
        sim.waiting = 'text';
    }
    else if(n.type === 'input_time') {
        simMsg(replVars(n.config.question||'', sim.context) + '\n🕐 Format: ' + (n.config.format||'HH:mm'));
        sim.waiting = 'text';
    }
    else if(n.type === 'buttons') {
        const btns = (n.config.options||'').split(',').map(s=>s.trim()).filter(Boolean);
        simBtns(replVars(n.config.text||'', sim.context), btns);
        sim.waiting = 'button';
    }
    else if(n.type === 'pic_choice') {
        const choices = (n.config.choices||'').split(',').map(s=>s.trim().split('|')[0]).filter(Boolean);
        simBtns(replVars(n.config.question||'', sim.context) + '\n🖼️ [Image choices]', choices);
        sim.waiting = 'button';
    }
    else if(n.type === 'payment') {
        simMsg('💳 Payment Request: ' + (n.config.currency||'MXN') + ' ' + (n.config.amount||'0') + '\n' + (n.config.description||''));
        sim.waiting = 'button';
    }
    else if(n.type === 'rating') {
        const max = parseInt(n.config.max_stars)||5;
        let stars = '';
        for(let i=1;i<=max;i++) stars += i + ' ';
        simMsg(replVars(n.config.question||'', sim.context) + '\n⭐ Rate 1-' + max);
        sim.waiting = 'text';
    }
    else if(n.type === 'file_upload') {
        simMsg(replVars(n.config.question||'', sim.context) + '\n📎 Allowed: ' + (n.config.allowed_types||'any') + ' (Max: ' + (n.config.max_size||'10') + 'MB)');
        sim.waiting = 'text';
    }
    else if(n.type === 'cards') {
        const cardLines = (n.config.cards_data||'').split('\n').filter(Boolean);
        const btns = cardLines.map(c => c.split('|')[0]).filter(Boolean);
        simBtns('🃏 [Cards]', btns.length ? btns : ['Card 1']);
        sim.waiting = 'button';
    }
    else if(n.type === 'list') {
        // Extract list options from sections config (format: SectionTitle|Opt1,Opt2\nSection2|Opt3)
        const opts = [];
        (n.config.sections||'').split('\n').forEach(line => {
            const parts = line.split('|');
            if(parts[1]) parts[1].split(',').forEach(o => { if(o.trim()) opts.push(o.trim()); });
        });
        if(opts.length > 0) {
            simBtns(replVars(n.config.text||'', sim.context) + '\n📋 Select an option:', opts);
        } else {
            simMsg(replVars(n.config.text||'', sim.context) + '\n📋 [List Menu]');
        }
        sim.waiting = 'button';
    }
    else if(n.type === 'input') {
        simMsg(replVars(n.config.question||'', sim.context));
        sim.waiting = 'text';
    }
    else if(n.type === 'condition') {
        const v = sim.context[n.config.variable] || '';
        const exp = n.config.expected || '';
        const op = n.config.operator || '==';
        let r = false;
        if(op==='==') r = v==exp; else if(op==='!=') r = v!=exp;
        else if(op==='contains') r = v.includes(exp);
        else if(op==='starts_with') r = v.startsWith(exp);
        else if(op==='ends_with') r = v.endsWith(exp);
        else if(op==='>') r = parseFloat(v)>parseFloat(exp);
        else if(op==='<') r = parseFloat(v)<parseFloat(exp);
        else if(op==='is_empty') r = !v; else if(op==='not_empty') r = !!v;
        let nx = nextSim(nodeId, r?'true':'false');
        if(!nx) nx = nextSim(nodeId);
        if(nx) runSim(nx);
    }
    else if(n.type === 'delay') {
        simMsg('⏳ Waiting ' + (n.config.seconds||3) + 's...');
        await pause((n.config.seconds||3)*1000);
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'ai_reply') {
        simMsg('🤖 [AI Response to: ' + replVars(n.config.prompt||'', sim.context).substring(0,50) + '...]');
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'ai_appointment_assistant') {
        simMsg(replVars(n.config.welcome_message || 'Hola, soy el asistente de citas. ¿Que servicio deseas agendar?', sim.context));
        sim.waiting = 'ai_appointment_assistant';
    }
    else if(n.type === 'set_variable') {
        sim.context[n.config.variable] = replVars(n.config.value||'', sim.context);
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'webhook') {
        simMsg('🌐 [Webhook: ' + (n.config.method||'POST') + ' ' + (n.config.url||'').substring(0,30) + ']');
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'jump') {
        if(n.config.target_node && BB.nodes[n.config.target_node]) runSim(n.config.target_node);
    }
    else if(n.type === 'script') {
        try {
            let res = 'executed';
            if(n.config.language === 'javascript') {
                const fn = new Function('context', n.config.code || 'return "done"');
                res = fn(sim.context) || 'executed';
            } else {
                res = '[PHP script - runs on server]';
            }
            sim.context[n.config.variable || 'script_result'] = String(res);
            simMsg('📜 Script: ' + String(res).substring(0, 50));
        } catch(err) {
            simMsg('❌ Script error: ' + err.message);
        }
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'ab_test') {
        const pct = parseInt(n.config.variant_a_pct) || 50;
        const isA = Math.random() * 100 < pct;
        simMsg('🔀 AB Test → ' + (isA ? (n.config.variant_a_label||'A') : (n.config.variant_b_label||'B')));
        let nx = nextSim(nodeId, isA ? 'variant_a' : 'variant_b');
        if(!nx) nx = nextSim(nodeId);
        if(nx) runSim(nx);
    }
    else if(n.type === 'typebot') {
        simMsg('🤖 [Linking to Bot: ' + (n.config.bot_id || 'unknown') + ']');
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'redirect') {
        const msg = replVars(n.config.message || '', sim.context);
        const url = replVars(n.config.url || '', sim.context);
        if(msg) simMsg(msg);
        if(n.config.send_url === 'true') simMsg('🔗 ' + url);
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'return') {
        simMsg('↩️ Return: ' + (replVars(n.config.return_value||'', sim.context) || 'end'));
    }
    else if(n.type === 'command') {
        simMsg('⌨️ Command trigger: ' + (n.config.command_name || '/start'));
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'reply') {
        simMsg('💬 Reply trigger: matches "' + (n.config.match_text || '') + '" (' + (n.config.match_type||'exact') + ')');
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'invalid') {
        simMsg('⚠️ ' + replVars(n.config.message || 'Invalid input', sim.context));
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    // ——— Integration simulations ———
    else if(n.type === 'intg_sheets') {
        simMsg('📊 Sheets: ' + (n.config.action||'append_row') + ' → Sheet "' + (n.config.sheet_name||'Sheet1') + '"');
        sim.context[n.config.variable||'sheets_result'] = 'success';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_analytics') {
        simMsg('📈 Analytics: Event "' + (n.config.event_name||'bot_event') + '" tracked');
        sim.context[n.config.variable||'analytics_result'] = 'tracked';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_http') {
        const url = replVars(n.config.url||'', sim.context);
        simMsg('🌐 HTTP ' + (n.config.method||'POST') + ' → ' + url.substring(0,40) + '...');
        sim.context[n.config.variable||'http_response'] = '{"status":200,"data":"simulated"}';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_email') {
        simMsg('✉️ Email → ' + replVars(n.config.to||'', sim.context));
        sim.context[n.config.variable||'email_status'] = 'sent';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_zapier') {
        simMsg('⚡ Zapier webhook triggered');
        sim.context[n.config.variable||'zapier_result'] = 'triggered';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_make') {
        simMsg('⚙️ Make.com scenario triggered');
        sim.context[n.config.variable||'make_result'] = 'triggered';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_pabbly') {
        simMsg('🔗 Pabbly workflow triggered');
        sim.context[n.config.variable||'pabbly_result'] = 'triggered';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_chatwoot') {
        simMsg('💬 Chatwoot: ' + (n.config.action||'create_contact'));
        sim.context[n.config.variable||'chatwoot_result'] = 'success';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_pixel') {
        simMsg('🎯 Meta Pixel: Event "' + (n.config.event_name||'Lead') + '" fired');
        sim.context[n.config.variable||'pixel_result'] = 'fired';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_openai') {
        const p = replVars(n.config.prompt||'', sim.context);
        simMsg('🧠 OpenAI (' + (n.config.model||'gpt-4o-mini') + '): "' + p.substring(0,40) + '..."');
        sim.context[n.config.variable||'openai_reply'] = '[Simulated OpenAI response for: ' + p.substring(0,30) + ']';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_calcom') {
        simMsg('📅 Cal.com: ' + (n.config.action||'get_availability'));
        sim.context[n.config.variable||'calcom_result'] = '{"available":true}';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_google_calendar') {
        const action = n.config.action || 'create_event';
        const varName = n.config.variable || 'resultado_calendar';
        simMsg('Google Calendar: ' + action);
        sim.context[varName] = action === 'check_availability' ? 'disponible' : 'ok';
        sim.context[varName + '_status'] = 'success';
        if(action === 'create_event') {
            sim.context[varName + '_id'] = sim.context[varName + '_id'] || 'sim-appointment-1';
            sim.context['appointment_id'] = sim.context['appointment_id'] || sim.context[varName + '_id'];
            sim.context['resultado_id'] = sim.context[varName + '_id'];
            const calendarCtx = Object.assign({}, sim.context, {
                fecha: replVars(n.config.date || sim.context.fecha || '', sim.context) || sim.context.fecha,
                hora: replVars(n.config.time || sim.context.hora || '', sim.context) || sim.context.hora,
                nombre: replVars(n.config.client_name || sim.context.nombre || '', sim.context) || sim.context.nombre,
                telefono: replVars(n.config.client_phone || sim.context.telefono || '', sim.context) || sim.context.telefono,
                motivo: replVars(n.config.reason || sim.context.motivo || '', sim.context) || sim.context.motivo
            });
            simMsg(replVars(n.config.confirmation_message || 'Cita agendada.', calendarCtx));
        }
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_chatnode') {
        simMsg('🤖 ChatNode query sent');
        sim.context[n.config.variable||'chatnode_reply'] = '[Simulated ChatNode reply]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_qrcode') {
        const data = replVars(n.config.data||'', sim.context);
        const url = 'https://api.qrserver.com/v1/create-qr-code/?size=' + (n.config.size||'300') + 'x' + (n.config.size||'300') + '&data=' + encodeURIComponent(data);
        simMsg('📱 QR Code generated for: ' + data.substring(0,30));
        sim.context[n.config.variable||'qr_url'] = url;
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_dify') {
        simMsg('🪄 Dify.AI query sent');
        sim.context[n.config.variable||'dify_reply'] = '[Simulated Dify response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_mistral') {
        simMsg('🌬️ Mistral (' + (n.config.model||'mistral-medium') + ') query sent');
        sim.context[n.config.variable||'mistral_reply'] = '[Simulated Mistral response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_elevenlabs') {
        simMsg('🔊 ElevenLabs TTS: generating audio...');
        sim.context[n.config.variable||'audio_url'] = 'https://example.com/simulated_audio.mp3';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_anthropic') {
        simMsg('🪶 Claude (' + (n.config.model||'claude-3.5-sonnet') + ') query sent');
        sim.context[n.config.variable||'claude_reply'] = '[Simulated Claude response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_together') {
        simMsg('👥 Together AI (' + (n.config.model||'Llama-3').split('/').pop() + ') query sent');
        sim.context[n.config.variable||'together_reply'] = '[Simulated Together response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_openrouter') {
        simMsg('🚀 OpenRouter (' + (n.config.model||'gpt-4o-mini') + ') query sent');
        sim.context[n.config.variable||'openrouter_reply'] = '[Simulated OpenRouter response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_nocodb') {
        simMsg('🗄️ NocoDB: ' + (n.config.action||'list') + ' on table');
        sim.context[n.config.variable||'nocodb_result'] = '{"success":true}';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_segment') {
        simMsg('📊 Segment: Event "' + (n.config.event_name||'Bot Interaction') + '" tracked');
        sim.context[n.config.variable||'segment_result'] = 'tracked';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_groq') {
        simMsg('⚡ Groq (' + (n.config.model||'llama-3.1-70b') + ') ultra-fast inference');
        sim.context[n.config.variable||'groq_reply'] = '[Simulated Groq response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_zendesk') {
        simMsg('🎫 Zendesk: ' + (n.config.action||'create_ticket'));
        sim.context[n.config.variable||'zendesk_result'] = '{"ticket_id":12345}';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_posthog') {
        simMsg('📊 Posthog: Event "' + (n.config.event_name||'bot_event') + '" captured');
        sim.context[n.config.variable||'posthog_result'] = 'captured';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_perplexity') {
        simMsg('🔍 Perplexity (' + (n.config.model||'sonar-small') + ') search query sent');
        sim.context[n.config.variable||'perplexity_reply'] = '[Simulated Perplexity response with web results]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_deepseek') {
        simMsg('⚛️ DeepSeek (' + (n.config.model||'deepseek-chat') + ') query sent');
        sim.context[n.config.variable||'deepseek_reply'] = '[Simulated DeepSeek response]';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_blink') {
        simMsg('💡 Blink: ' + (n.config.action||'send_notification'));
        sim.context[n.config.variable||'blink_result'] = 'success';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_gmail') {
        simMsg('📧 Gmail → ' + replVars(n.config.to||'', sim.context));
        sim.context[n.config.variable||'gmail_status'] = 'sent';
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'intg_woocommerce') {
        const wooAction = n.config.woo_action || 'get_order';
        const varName = n.config.variable || 'woo_result';
        if(wooAction === 'get_order') {
            const oid = replVars(n.config.order_id || '', sim.context);
            simMsg('🛒 WooCommerce: Looking up order #' + oid);
            sim.context[varName] = '🛒 *Order #' + oid + '*\n\n✅ *Status:* Processing\n👤 *Customer:* John Doe\n💵 *Total:* USD 99.99';
            sim.context[varName+'_status'] = 'processing';
            sim.context[varName+'_total'] = 'USD 99.99';
            sim.context[varName+'_error'] = 'false';
        } else if(wooAction === 'search_products') {
            simMsg('🔍 WooCommerce: Searching "' + replVars(n.config.search_query||'', sim.context) + '"');
            sim.context[varName] = '1. *Sample Product* — 29.99\n2. *Another Product* — 49.99';
            sim.context[varName+'_count'] = '2';
        } else {
            simMsg('📂 WooCommerce: Getting categories');
            sim.context[varName] = '1. Electronics (12)\n2. Clothing (8)\n3. Home (5)';
        }
        const nx = nextSim(nodeId); if(nx) runSim(nx);
    }
    else if(n.type === 'end') { simMsg('✅ Flow ended.'); }
    else { const nx = nextSim(nodeId); if(nx) runSim(nx); }
}

function nextSim(id, handle) {
    if(handle && handle !== 'default') {
        // Looking for a specific handle (button text, 'true'/'false', etc.)
        const edge = BB.edges.find(e => e.from === id && e.handle === handle);
        return edge ? edge.to : null;
    }
    // Default/no handle: prefer explicit default, then first edge without a button handle, then any first edge
    const defaultEdge = BB.edges.find(e => e.from === id && (!e.handle || e.handle === 'default'));
    if(defaultEdge) return defaultEdge.to;
    // Last resort: first edge from this node
    const anyEdge = BB.edges.find(e => e.from === id);
    return anyEdge ? anyEdge.to : null;
}

function pause(ms) { return new Promise(r => setTimeout(r, ms)); }
function replVars(text, ctx) {
    return (text || '').replace(/\{\{(.*?)\}\}/g, (m, k) => {
        const key = String(k || '').trim();
        return Object.prototype.hasOwnProperty.call(ctx || {}, key) ? String(ctx[key]) : m;
    });
}

function simMsg(t) {
    const d = document.createElement('div');
    d.className = 'chat-msg bot'; d.textContent = t;
    $('#preview-chat').appendChild(d); scrollChat();
}

function simBtns(text, btns) {
    const d = document.createElement('div');
    d.className = 'chat-msg bot';
    d.innerHTML = `<div>${escHtml(text)}</div><div class="chat-btn-group">${btns.map(b => `<div class="chat-btn" onclick="simBtnClick('${escHtml(b)}')">${escHtml(b)}</div>`).join('')}</div>`;
    $('#preview-chat').appendChild(d); scrollChat();
}

window.simBtnClick = function(t) {
    simUserMsg(t);
    // Route through the button edge system
    if(sim.currentNode) {
        const n = sim.currentNode;
        const btnLikeTypes = ['buttons','list','pic_choice','cards'];
        if(btnLikeTypes.includes(n.type)) {
            // Store selection in context
            sim.context['last_selection'] = t;
            if(n.config.variable) sim.context[n.config.variable] = t;
            sim.waiting = false;

            // Multi-strategy edge matching (mirrors backend logic)
            let nx = null;

            // Strategy 1: Exact match on handle text
            nx = nextSim(n.id, t);

            // Strategy 2: Case-insensitive match
            if(!nx) {
                const edge = BB.edges.find(e => e.from === n.id && e.handle && e.handle.toLowerCase().trim() === t.toLowerCase().trim());
                if(edge) nx = edge.to;
            }

            // Strategy 3: Numeric index (user typed "1", "2", etc. — unlikely via button click but good fallback)
            if(!nx && /^\d+$/.test(t.trim())) {
                const idx = parseInt(t.trim()) - 1;
                const btnEdges = BB.edges.filter(e => e.from === n.id && e.handle && e.handle !== 'default');
                if(idx >= 0 && idx < btnEdges.length) nx = btnEdges[idx].to;
            }

            // Strategy 4: Fallback to default handle
            if(!nx) nx = nextSim(n.id);

            if(nx) runSim(nx);
            return;
        }
    }
    processSim(t);
};

window.handlePreviewInput = function(e) { if(e.key==='Enter') sendPreviewMessage(); };

window.sendPreviewMessage = function() {
    const inp = $('#preview-input');
    const t = inp.value.trim(); if(!t) return;
    simUserMsg(t); inp.value = ''; processSim(t);
};

function simUserMsg(t) {
    const d = document.createElement('div');
    d.className = 'chat-msg user'; d.textContent = t;
    $('#preview-chat').appendChild(d); scrollChat();
}

function processSimAppointmentAssistant(n, text) {
    const cfg = n.config || {};
    const nameKey = cfg.name_variable || 'nombre';
    const phoneKey = cfg.phone_variable || 'telefono';
    const dateKey = cfg.date_variable || 'fecha';
    const timeKey = cfg.time_variable || 'hora';
    const reasonKey = cfg.reason_variable || 'motivo';
    sim.context.last_message = text;

    const phone = text.match(/(\+?\d[\d\s-]{6,}\d)/);
    const date = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    const time = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if(phone && !sim.context[phoneKey]) sim.context[phoneKey] = phone[1].replace(/\s+/g, '');
    if(date && !sim.context[dateKey]) sim.context[dateKey] = date[1];
    if(time && !sim.context[timeKey]) sim.context[timeKey] = time[0];
    if(!sim.context[nameKey] && !phone && !date && !time && text.split(/\s+/).length <= 4) sim.context[nameKey] = text;
    if(!sim.context[reasonKey] && text.length > 3 && !date && !time && !phone && sim.context[nameKey] && sim.context[nameKey] !== text) sim.context[reasonKey] = text;
    if(!sim.context[reasonKey] && /corte|consulta|servicio|cita|comprar|reunion/i.test(text)) sim.context[reasonKey] = text;

    const missing = [];
    if(!sim.context[nameKey]) missing.push('nombre');
    if(!sim.context[phoneKey]) missing.push('telefono');
    if(!sim.context[dateKey]) missing.push('fecha en formato YYYY-MM-DD');
    if(!sim.context[timeKey]) missing.push('hora en formato HH:mm');
    if(!sim.context[reasonKey]) missing.push('motivo o servicio');

    if(missing.length) {
        simMsg('Perfecto. Para agendar necesito: ' + missing[0] + '.');
        sim.waiting = 'ai_appointment_assistant';
        return;
    }

    sim.context[cfg.ready_variable || 'ready_to_book'] = 'true';
    sim.context[cfg.reply_variable || 'ai_cita_respuesta'] = 'Datos completos para agendar.';
    simMsg('Listo, ya tengo todos los datos. Voy a revisar la disponibilidad y agendar la cita.');
    sim.waiting = false;
    const nx = nextSim(n.id);
    if(nx) runSim(nx);
}

function processSim(text) {
    if(!sim.waiting) return;
    const n = sim.currentNode;
    const inputTypes = ['input','input_text','input_number','input_email','input_website','input_date','input_time','input_phone','rating','file_upload'];
    const btnLikeTypes = ['buttons','list','pic_choice','cards'];
    if(sim.waiting === 'ai_appointment_assistant' && n.type === 'ai_appointment_assistant') {
        processSimAppointmentAssistant(n, text);
        return;
    }
    if(sim.waiting === 'text' && inputTypes.includes(n.type)) {
        // ——— Validation ———
        const validationResult = validateSimInput(n, text);
        if(!validationResult.valid) {
            // Show retry message
            const retryMsg = n.config.retry_message || validationResult.message || 'Invalid input. Please try again.';
            simMsg(replVars(retryMsg, sim.context));
            return; // Stay in waiting state
        }
        sim.context[n.config.variable || 'input'] = text;
    } else if(sim.waiting === 'button' && btnLikeTypes.includes(n.type)) {
        sim.context['last_selection'] = text;
        if(n.config.variable) sim.context[n.config.variable] = text;
    } else if(sim.waiting === 'button' && n.type === 'payment') {
        sim.context[n.config.variable || 'payment_status'] = 'paid';
    } else {
        sim.context['last_selection'] = text;
    }
    sim.waiting = false;

    // For button-like nodes, try to find edge matching the selected button text
    let nx = null;
    if(btnLikeTypes.includes(n.type)) {
        // Strategy 1: Exact match on button text as handle
        nx = nextSim(n.id, text);

        // Strategy 2: Case-insensitive match
        if(!nx) {
            const edge = BB.edges.find(e => e.from === n.id && e.handle && e.handle.toLowerCase().trim() === text.toLowerCase().trim());
            if(edge) nx = edge.to;
        }

        // Strategy 3: Numeric index matching (user typed "1", "2", etc.)
        if(!nx && /^\d+$/.test(text.trim())) {
            const idx = parseInt(text.trim()) - 1;
            const btnEdges = BB.edges.filter(e => e.from === n.id && e.handle && e.handle !== 'default');
            if(idx >= 0 && idx < btnEdges.length) nx = btnEdges[idx].to;
        }

        // Strategy 4: Partial/contains match
        if(!nx) {
            const tl = text.toLowerCase().trim();
            const edge = BB.edges.find(e => {
                if(e.from !== n.id || !e.handle || e.handle === 'default') return false;
                const h = e.handle.toLowerCase().trim();
                return h.includes(tl) || tl.includes(h);
            });
            if(edge) nx = edge.to;
        }

        // Strategy 5: Fallback to default handle
        if(!nx) nx = nextSim(n.id);
    } else {
        nx = nextSim(n.id);
    }
    if(nx) runSim(nx);
}

/**
 * Validate simulator input based on node type
 */
function validateSimInput(node, text) {
    const type = node.type;
    const d = node.config || {};

    // Required check
    if((d.required||'true') === 'true' && (!text || !text.trim())) {
        return {valid: false, message: d.retry_message || 'This field is required.'};
    }

    if(type === 'input_text') {
        if(d.min_length && text.length < parseInt(d.min_length)) return {valid: false, message: `Please enter at least ${d.min_length} characters.`};
        if(d.max_length && text.length > parseInt(d.max_length)) return {valid: false, message: `Please enter at most ${d.max_length} characters.`};
        if(d.regex) { try { if(!new RegExp(d.regex).test(text)) return {valid: false, message: d.regex_error || 'Input does not match the expected format.'}; } catch(e){} }
    }
    if(type === 'input_email') {
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if(!emailRe.test(text)) return {valid: false, message: 'This email doesn\'t seem to be valid. Can you check it?'};
    }
    if(type === 'input_website') {
        if(!/^https?:\/\/.+/i.test(text)) return {valid: false, message: 'Please enter a valid URL starting with https://.'};
    }
    if(type === 'input_number') {
        const num = parseFloat(text);
        if(isNaN(num)) return {valid: false, message: 'Please enter a valid number.'};
        if(d.min !== '' && d.min !== undefined && num < parseFloat(d.min)) return {valid: false, message: `Number must be at least ${d.min}.`};
        if(d.max !== '' && d.max !== undefined && num > parseFloat(d.max)) return {valid: false, message: `Number must be at most ${d.max}.`};
    }
    if(type === 'input_phone') {
        const cleaned = text.replace(/[\s\-\(\)]/g, '');
        if(!/^[\+]?[0-9]{7,15}$/.test(cleaned)) return {valid: false, message: 'Please enter a valid phone number.'};
    }
    if(type === 'input_date') {
        const fmt = d.format || 'YYYY-MM-DD';
        if(fmt === 'YYYY-MM-DD' && !/^\d{4}-\d{2}-\d{2}$/.test(text)) return {valid: false, message: 'Please enter a date in YYYY-MM-DD format.'};
        if(fmt === 'DD/MM/YYYY' && !/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return {valid: false, message: 'Please enter a date in DD/MM/YYYY format.'};
        if(fmt === 'MM/DD/YYYY' && !/^\d{2}\/\d{2}\/\d{4}$/.test(text)) return {valid: false, message: 'Please enter a date in MM/DD/YYYY format.'};
        if(fmt === 'DD-MM-YYYY' && !/^\d{2}-\d{2}-\d{4}$/.test(text)) return {valid: false, message: 'Please enter a date in DD-MM-YYYY format.'};
    }
    if(type === 'input_time') {
        if(!/^\d{1,2}:\d{2}/.test(text)) return {valid: false, message: 'Please enter a valid time (e.g. 14:30).'};
    }
    if(type === 'rating') {
        const num = parseInt(text);
        const max = parseInt(d.max_stars) || 5;
        if(isNaN(num) || num < 1 || num > max) return {valid: false, message: `Please enter a rating between 1 and ${max}.`};
    }
    return {valid: true};
}

function scrollChat() { const c = $('#preview-chat'); c.scrollTop = c.scrollHeight; }

// ===================== PUBLISH & INTEGRATION MODAL =====================

let pmLinkedIds = new Set((window.linkedInstanceIds || []).map(Number));
let pmPublished = false;

window.openPublishModal = function() {
    const modal = document.getElementById('publish-modal');
    if(!modal) return;
    modal.style.display = 'flex';
    pmPublished = false;
    updatePmStatus();
    renderInstances();
};

window.closePublishModal = function() {
    const modal = document.getElementById('publish-modal');
    if(modal) modal.style.display = 'none';
};

// Close on overlay click
document.addEventListener('click', e => {
    if(e.target && e.target.id === 'publish-modal') {
        closePublishModal();
    }
});

function updatePmStatus() {
    const saveEl = document.getElementById('pm-save-status');
    const connEl = document.getElementById('pm-connect-status');
    
    if(saveEl) {
        const icon = saveEl.querySelector('i');
        if(pmPublished) {
            icon.className = 'fas fa-circle-check';
            icon.style.color = '#10b981';
            saveEl.classList.add('done');
        } else {
            icon.className = 'fas fa-circle';
            icon.style.color = '#94a3b8';
            saveEl.classList.remove('done');
        }
    }
    if(connEl) {
        const icon = connEl.querySelector('i');
        if(pmLinkedIds.size > 0) {
            icon.className = 'fas fa-circle-check';
            icon.style.color = '#10b981';
            connEl.classList.add('done');
        } else {
            icon.className = 'fas fa-circle';
            icon.style.color = '#94a3b8';
            connEl.classList.remove('done');
        }
    }

    // Update linked summary
    const summary = document.getElementById('pm-linked-summary');
    const summaryText = document.getElementById('pm-linked-summary-text');
    if(summary && summaryText) {
        if(pmLinkedIds.size > 0 && pmPublished) {
            summary.style.display = 'block';
            summaryText.textContent = `This bot is linked to ${pmLinkedIds.size} WhatsApp number${pmLinkedIds.size>1?'s':''} and is actively responding to messages.`;
        } else {
            summary.style.display = 'none';
        }
    }

    // Update instance count badge
    const countEl = document.getElementById('pm-instance-count');
    if(countEl) {
        countEl.textContent = pmLinkedIds.size + ' connected';
        countEl.style.background = pmLinkedIds.size > 0 ? '#dcfce7' : '#f1f5f9';
        countEl.style.color = pmLinkedIds.size > 0 ? '#15803d' : '#64748b';
    }
}

function renderInstances() {
    const listEl = document.getElementById('pm-instances-list');
    const emptyEl = document.getElementById('pm-no-instances');
    const instances = window.waInstances || [];

    if(!instances.length) {
        listEl.style.display = 'none';
        emptyEl.style.display = 'block';
        return;
    }

    emptyEl.style.display = 'none';
    listEl.style.display = 'flex';

    let html = '';
    instances.forEach(inst => {
        const id = parseInt(inst.id);
        const isLinked = pmLinkedIds.has(id);
        const name = inst.name || inst.pid || 'WhatsApp Instance';
        const detail = inst.pid || inst.ids || 'ID: ' + inst.id;
        const avatar = inst.avatar
            ? `<img src="${inst.avatar}" alt="${name}">`
            : `<i class="fab fa-whatsapp"></i>`;

        html += `
        <div class="pm-instance-card ${isLinked ? 'linked' : ''}" id="pm-inst-${id}">
            <div class="pm-instance-avatar">${avatar}</div>
            <div class="pm-instance-info">
                <div class="pm-instance-name">${escapeHtml(name)}</div>
                <div class="pm-instance-detail">${escapeHtml(detail)}</div>
            </div>
            <div class="pm-instance-actions">
                ${isLinked 
                    ? `<span class="pm-instance-status connected"><i class="fas fa-check"></i> Linked</span>
                       <button class="pm-btn pm-btn-danger" style="padding:6px 10px;font-size:11px;" onclick="toggleInstance(${id}, false)">
                           <i class="fas fa-unlink"></i> Unlink
                       </button>`
                    : `<button class="pm-btn pm-btn-success" style="padding:6px 12px;font-size:11px;" onclick="toggleInstance(${id}, true)">
                           <i class="fas fa-link"></i> Link
                       </button>`
                }
            </div>
        </div>`;
    });

    listEl.innerHTML = html;
    updatePmStatus();
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
}

window.publishBot = function() {
    const btn = document.getElementById('pm-publish-btn');
    if(btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Publishing...';
    }

    // Build same payload as saveFlow
    const blocks = Object.values(BB.nodes).map(n => ({
        id: n.id, type: n.type, pos_x: Math.round(n.x), pos_y: Math.round(n.y), data: n.config
    }));
    const edges = BB.edges.map(e => ({
        id: 'edge_' + e.from.substring(0,8) + '_' + e.to.substring(0,8),
        source: e.from, target: e.to,
        data: { condition_type: e.handle === 'true' || e.handle === 'false' ? 'condition' : null, condition_value: e.handle }
    }));

    const fd = new FormData();
    fd.append('bot_id', window.bsConfig.bot_id);
    fd.append('blocks', JSON.stringify(blocks));
    fd.append('edges', JSON.stringify(edges));
    fd.append('publish', '1');
    fd.append(window.bsConfig.csrf_name, window.bsConfig.csrf_hash);

    // Include bot settings (keywords & enabled toggle)
    const enableKw = document.getElementById('pm-enable-keyword');
    const stopKw = document.getElementById('pm-stop-keyword');
    const botEnabled = document.getElementById('pm-bot-enabled');
    if(enableKw) {
        fd.append('enable_keyword', enableKw.value);
        fd.append('trigger_keywords', enableKw.value); // Sync trigger_keywords
    }
    if(stopKw) fd.append('stop_keyword', stopKw.value);
    if(botEnabled) fd.append('bot_enabled', botEnabled.checked ? '1' : '0');

    // New settings: keyword match type and chat type
    const matchType2 = document.getElementById('pm-keyword-match-type');
    if(matchType2) fd.append('keyword_match_type', matchType2.value);
    const chatTypeRadio2 = document.querySelector('input[name="pm-chat-type"]:checked');
    if(chatTypeRadio2) fd.append('chat_type', chatTypeRadio2.value);

    fetch(window.bsConfig.save_url, { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    .then(r => r.json())
    .then(d => {
        pmPublished = true;
        BB.dirty = false;
        const st = document.getElementById('save-status');
        if(st) { st.innerHTML = '<i class="fas fa-check-circle"></i> Published'; st.className = 'saved'; }
        if(btn) {
            btn.innerHTML = '<i class="fas fa-check-circle"></i> Published!';
            btn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            setTimeout(() => {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-rocket"></i> Publish Now';
                btn.style.background = '';
            }, 2000);
        }
        updatePmStatus();
        showToast('Bot published successfully!', 'success');
    })
    .catch(err => {
        console.error('Publish error:', err);
        if(btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Error';
            setTimeout(() => { btn.innerHTML = '<i class="fas fa-rocket"></i> Publish Now'; }, 2000);
        }
        showToast('Failed to publish bot', 'error');
    });
};

window.toggleInstance = function(instanceId, link) {
    const card = document.getElementById('pm-inst-' + instanceId);
    if(card) {
        const actionsEl = card.querySelector('.pm-instance-actions');
        if(actionsEl) actionsEl.innerHTML = '<i class="fas fa-circle-notch fa-spin" style="color:#94a3b8;"></i>';
    }

    const url = link ? window.bsConfig.link_url : window.bsConfig.unlink_url;
    const fd = new FormData();
    fd.append('bot_id', window.bsConfig.bot_id);
    fd.append('instance_id', instanceId);
    fd.append(window.bsConfig.csrf_name, window.bsConfig.csrf_hash);

    fetch(url, { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' } })
    .then(r => r.json())
    .then(d => {
        if(d.status === 'success') {
            if(link) {
                pmLinkedIds.add(instanceId);
                pmPublished = true; // linking also publishes
                showToast('Bot linked to WhatsApp instance!', 'success');
            } else {
                pmLinkedIds.delete(instanceId);
                showToast('Bot unlinked from instance', 'success');
            }
            renderInstances();
        } else {
            showToast(d.message || 'Failed', 'error');
            renderInstances();
        }
    })
    .catch(err => {
        console.error('Toggle instance error:', err);
        showToast('Connection error', 'error');
        renderInstances();
    });
};

window.publishAndConnect = function() {
    // If not published yet, publish first then close
    if(!pmPublished) {
        // Quick save + publish
        const blocks = Object.values(BB.nodes).map(n => ({
            id: n.id, type: n.type, pos_x: Math.round(n.x), pos_y: Math.round(n.y), data: n.config
        }));
        const edges = BB.edges.map(e => ({
            id: 'edge_' + e.from.substring(0,8) + '_' + e.to.substring(0,8),
            source: e.from, target: e.to,
            data: { condition_type: e.handle === 'true' || e.handle === 'false' ? 'condition' : null, condition_value: e.handle }
        }));

        const fd = new FormData();
        fd.append('bot_id', window.bsConfig.bot_id);
        fd.append('blocks', JSON.stringify(blocks));
        fd.append('edges', JSON.stringify(edges));
        fd.append('publish', '1');
        fd.append(window.bsConfig.csrf_name, window.bsConfig.csrf_hash);

        // Include bot settings (keywords & enabled toggle)
        const enableKw = document.getElementById('pm-enable-keyword');
        const stopKw = document.getElementById('pm-stop-keyword');
        const botEnabled = document.getElementById('pm-bot-enabled');
        if(enableKw) {
            fd.append('enable_keyword', enableKw.value);
            fd.append('trigger_keywords', enableKw.value);
        }
        if(stopKw) fd.append('stop_keyword', stopKw.value);
        if(botEnabled) fd.append('bot_enabled', botEnabled.checked ? '1' : '0');

        fetch(window.bsConfig.save_url, { method: 'POST', body: fd, headers: { 'X-Requested-With': 'XMLHttpRequest' } })
        .then(r => r.json())
        .then(() => {
            pmPublished = true;
            BB.dirty = false;
            const st = document.getElementById('save-status');
            if(st) { st.innerHTML = '<i class="fas fa-check-circle"></i> Published'; st.className = 'saved'; }
            updatePmStatus();
            showToast('Bot saved & published!', 'success');
            closePublishModal();
        })
        .catch(() => { showToast('Failed to save', 'error'); });
    } else {
        showToast('All changes saved!', 'success');
        closePublishModal();
    }
};

// ===================== SAVE BOT SETTINGS =====================
window.saveBotSettings = function() {
    const btn = document.getElementById('pm-save-settings-btn');
    if(btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Saving...';
    }

    const enableKw = document.getElementById('pm-enable-keyword');
    const stopKw = document.getElementById('pm-stop-keyword');
    const botEnabled = document.getElementById('pm-bot-enabled');

    const fd = new FormData();
    fd.append('bot_id', window.bsConfig.bot_id);
    fd.append(window.bsConfig.csrf_name, window.bsConfig.csrf_hash);
    if(enableKw) {
        fd.append('enable_keyword', enableKw.value);
        fd.append('trigger_keywords', enableKw.value); // Keep trigger_keywords in sync
    }
    if(stopKw) fd.append('stop_keyword', stopKw.value);
    if(botEnabled) fd.append('bot_enabled', botEnabled.checked ? '1' : '0');

    // New settings: keyword match type and chat type
    const matchType = document.getElementById('pm-keyword-match-type');
    if(matchType) fd.append('keyword_match_type', matchType.value);
    const chatTypeRadio = document.querySelector('input[name="pm-chat-type"]:checked');
    if(chatTypeRadio) fd.append('chat_type', chatTypeRadio.value);

    fetch(window.bsConfig.settings_url, {
        method: 'POST', body: fd,
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
    .then(r => r.json())
    .then(d => {
        if(d.status === 'success') {
            showToast('Bot settings saved!', 'success');
            if(btn) {
                btn.innerHTML = '<i class="fas fa-check-circle"></i> Saved!';
                btn.style.borderColor = '#10b981';
                btn.style.color = '#10b981';
                setTimeout(() => {
                    btn.disabled = false;
                    btn.innerHTML = '<i class="fas fa-save"></i> Save Settings';
                    btn.style.borderColor = '';
                    btn.style.color = '';
                }, 2000);
            }
        } else {
            showToast(d.message || 'Failed to save settings', 'error');
            if(btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fas fa-save"></i> Save Settings';
            }
        }
    })
    .catch(err => {
        console.error('Save settings error:', err);
        showToast('Failed to save settings', 'error');
        if(btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-save"></i> Save Settings';
        }
    });
};

})();
