<style>
    .token-card {
        border-radius: 14px;
        border: 1px solid rgba(99, 102, 241, 0.1);
        transition: all 0.3s ease;
        background: rgba(255,255,255,0.9);
        backdrop-filter: blur(10px);
        box-shadow: 0 2px 8px rgba(99, 102, 241, 0.05);
    }
    .token-card:hover {
        box-shadow: 0 8px 30px rgba(99, 102, 241, 0.12), 0 2px 8px rgba(0,0,0,0.04);
        transform: translateY(-2px);
        border-color: rgba(99, 102, 241, 0.18);
    }
    .token-value {
        font-family: 'JetBrains Mono', monospace;
        font-size: 13px;
        background: #f1f5f9;
        padding: 8px 14px;
        border-radius: 10px;
        word-break: break-all;
        position: relative;
    }
    .new-token-modal .modal-content {
        border-radius: 16px;
        border: none;
    }
    .token-stat {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #64748b;
    }
    .token-stat i { font-size: 11px; }
    .perm-badge {
        font-size: 10px;
        padding: 2px 8px;
        border-radius: 12px;
        background: #ede9fe;
        color: #6d28d9;
        font-weight: 600;
    }
    .token-created-alert {
        background: linear-gradient(135deg, #dcfce7, #d1fae5);
        border: 1px solid #86efac;
        border-radius: 12px;
        padding: 16px;
    }
    .token-display-full {
        font-family: 'JetBrains Mono', monospace;
        font-size: 14px;
        background: #1e1e2e;
        color: #a6e3a1;
        padding: 12px 16px;
        border-radius: 10px;
        word-break: break-all;
        cursor: pointer;
        user-select: all;
    }
    @keyframes slideIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
    .token-card { animation: slideIn 0.3s ease forwards; }
    .token-card:nth-child(2) { animation-delay: 0.05s; }
    .token-card:nth-child(3) { animation-delay: 0.1s; }
</style>

<div class="d-flex justify-content-between align-items-center mb-4">
    <div>
        <h5 class="fw-bold mb-1"><i class="fad fa-key text-primary me-2"></i> <?php _e("API Tokens") ?></h5>
        <p class="text-muted small mb-0"><?php _e("Create and manage your API access tokens") ?></p>
    </div>
    <button class="btn btn-primary b-r-10" data-bs-toggle="modal" data-bs-target="#createTokenModal">
        <i class="fad fa-plus me-1"></i> <?php _e("Create Token") ?>
    </button>
</div>

<!-- New token alert (shown after creation via JS) -->
<div class="token-created-alert mb-4 d-none" id="newTokenAlert">
    <div class="d-flex align-items-start gap-3">
        <i class="fad fa-check-circle text-success fa-lg mt-1"></i>
        <div class="flex-grow-1">
            <strong class="d-block mb-1"><?php _e("Token Created Successfully!") ?></strong>
            <p class="small text-muted mb-2"><?php _e("Copy this token now — it won't be shown again after you leave this page.") ?></p>
            <div class="token-display-full" id="newTokenValue" onclick="copyNewToken()">
                <!-- Filled by JS -->
            </div>
            <div class="d-flex gap-2 mt-2">
                <button class="btn btn-sm btn-success b-r-8" onclick="copyNewToken()">
                    <i class="fad fa-copy me-1"></i> <?php _e("Copy Token") ?>
                </button>
                <button class="btn btn-sm btn-outline-secondary b-r-8" onclick="document.getElementById('newTokenAlert').classList.add('d-none')">
                    <i class="fad fa-times me-1"></i> <?php _e("Dismiss") ?>
                </button>
            </div>
        </div>
    </div>
</div>

<?php if (empty($tokens)): ?>
    <div class="text-center p-5">
        <div style="font-size: 64px; opacity: 0.1;"><i class="fad fa-key"></i></div>
        <h5 class="text-muted"><?php _e("No API tokens yet") ?></h5>
        <p class="text-muted"><?php _e("Create your first token to start using the API") ?></p>
        <button class="btn btn-primary b-r-10" data-bs-toggle="modal" data-bs-target="#createTokenModal">
            <i class="fad fa-plus me-1"></i> <?php _e("Create Token") ?>
        </button>
    </div>
<?php else: ?>
    <div class="row g-3">
        <?php foreach ($tokens as $token): ?>
            <div class="col-md-6">
                <div class="card token-card">
                    <div class="card-body p-4">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <div>
                                <h6 class="fw-bold mb-1">
                                    <i class="fad fa-key me-1" style="color: #6366f1;"></i>
                                    <?php echo htmlspecialchars($token['name']) ?>
                                </h6>
                                <div class="d-flex flex-wrap gap-3 mt-1">
                                    <span class="token-stat">
                                        <i class="fad fa-calendar"></i>
                                        <?php echo date('M j, Y', $token['created']) ?>
                                    </span>
                                    <?php if (!empty($token['last_used'])): ?>
                                    <span class="token-stat">
                                        <i class="fad fa-clock"></i>
                                        <?php _e("Used") ?>: <?php echo date('M j H:i', $token['last_used']) ?>
                                    </span>
                                    <?php endif; ?>
                                    <span class="token-stat">
                                        <i class="fad fa-tachometer-alt"></i>
                                        <?php echo $token['rate_limit'] ?? 60 ?>/min
                                    </span>
                                    <?php if (!empty($token['usage_count'])): ?>
                                    <span class="token-stat">
                                        <i class="fad fa-chart-bar"></i>
                                        <?php echo number_format($token['usage_count']) ?> <?php _e("calls") ?>
                                    </span>
                                    <?php endif; ?>
                                </div>
                            </div>
                            <span class="badge <?php echo $token['status'] ? 'bg-success' : 'bg-secondary' ?> rounded-pill">
                                <?php echo $token['status'] ? __('Active') : __('Revoked') ?>
                            </span>
                        </div>

                        <?php if (!empty($token['expires_at']) && $token['expires_at'] > 0): ?>
                        <div class="mb-2">
                            <?php if ($token['expires_at'] < time()): ?>
                            <small class="text-danger"><i class="fad fa-exclamation-triangle me-1"></i><?php _e("Expired") ?> <?php echo date('M j, Y', $token['expires_at']) ?></small>
                            <?php else: ?>
                            <small class="text-muted"><i class="fad fa-hourglass me-1"></i><?php _e("Expires") ?>: <?php echo date('M j, Y', $token['expires_at']) ?></small>
                            <?php endif; ?>
                        </div>
                        <?php endif; ?>

                        <div class="token-value mb-3" id="token-<?php echo $token['ids'] ?>">
                            <?php echo substr($token['token'], 0, 12) . '••••••••••••••••' ?>
                        </div>

                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-outline-primary b-r-8" onclick="copyToken('<?php echo $token['token'] ?>')">
                                <i class="fad fa-copy me-1"></i> <?php _e("Copy") ?>
                            </button>
                            <button class="btn btn-sm btn-outline-warning b-r-8" onclick="regenerateToken('<?php echo $token['ids'] ?>')">
                                <i class="fad fa-sync me-1"></i> <?php _e("Regenerate") ?>
                            </button>
                            <button class="btn btn-sm btn-outline-danger b-r-8" onclick="revokeToken('<?php echo $token['ids'] ?>')">
                                <i class="fad fa-trash me-1"></i> <?php _e("Revoke") ?>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
<?php endif; ?>

<!-- Create Token Modal -->
<div class="modal fade new-token-modal" id="createTokenModal" tabindex="-1">
    <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content shadow-lg" style="border-radius: 16px; border: none;">
            <div class="modal-header border-bottom-0 p-4">
                <h5 class="modal-title fw-bold"><i class="fad fa-key text-primary me-2"></i> <?php _e("Create API Token") ?></h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body p-4 pt-0">
                <form action="<?php echo base_url('api_automation/create_token') ?>" method="post" class="actionForm" data-callback="onTokenCreated">
                    <div class="mb-3">
                        <label class="form-label fw-bold"><?php _e("Token Name") ?> <span class="text-danger">*</span></label>
                        <input type="text" name="name" class="form-control b-r-10" placeholder="<?php _e("e.g. Production API, Mobile App") ?>" required>
                        <small class="text-muted"><?php _e("A descriptive name to identify this token") ?></small>
                    </div>
                    <div class="row g-3 mb-3">
                        <div class="col-md-6">
                            <label class="form-label fw-bold"><?php _e("Rate Limit") ?></label>
                            <div class="input-group">
                                <input type="number" name="rate_limit" class="form-control b-r-10" value="60" min="10" max="1000">
                                <span class="input-group-text">/min</span>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-bold"><?php _e("Expires After") ?></label>
                            <select name="expires_days" class="form-select b-r-10">
                                <option value="0"><?php _e("Never") ?></option>
                                <option value="30">30 <?php _e("days") ?></option>
                                <option value="90">90 <?php _e("days") ?></option>
                                <option value="180">180 <?php _e("days") ?></option>
                                <option value="365">1 <?php _e("year") ?></option>
                            </select>
                        </div>
                    </div>
                    <div class="alert alert-warning border-0 b-r-10 small">
                        <i class="fad fa-exclamation-triangle me-1"></i>
                        <?php _e("Your token will be shown only once. Copy it immediately after creation.") ?>
                    </div>
                    <button type="submit" class="btn btn-primary w-100 b-r-10 py-2 fw-bold" style="background: linear-gradient(135deg, #6366f1, #8b5cf6); border: none;">
                        <i class="fad fa-plus-circle me-1"></i> <?php _e("Generate Token") ?>
                    </button>
                </form>
            </div>
        </div>
    </div>
</div>

<script>
// Called by framework's actionForm callback after successful token creation
function onTokenCreated(result) {
    if (result && result.status === 'success' && result.data && result.data.token) {
        // Close the modal
        var modal = bootstrap.Modal.getInstance(document.getElementById('createTokenModal'));
        if (modal) modal.hide();

        // Show the token in the alert banner
        document.getElementById('newTokenValue').textContent = result.data.token;
        document.getElementById('newTokenAlert').classList.remove('d-none');
        
        // Scroll to top to show the token
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Reload the page after 8 seconds to show the new token in the list
        // (gives user time to copy)
        setTimeout(function() {
            location.reload();
        }, 8000);
    } else if (result && result.status === 'success') {
        // Fallback: just reload
        setTimeout(function() { location.reload(); }, 1500);
    }
}

function copyToken(token) {
    navigator.clipboard.writeText(token).then(function() {
        if (typeof iziToast !== 'undefined') {
            iziToast.show({
                theme: 'dark',
                icon: 'fad fa-check',
                title: '',
                position: 'bottomCenter',
                message: 'Token copied to clipboard!',
                backgroundColor: '#04c8c8',
                progressBarColor: 'rgb(255, 255, 255, 0.5)',
            });
        } else {
            alert('Token copied!');
        }
    }).catch(function() {
        // Fallback for older browsers
        var textarea = document.createElement('textarea');
        textarea.value = token;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('Token copied!');
    });
}

function copyNewToken() {
    var token = document.getElementById('newTokenValue').textContent.trim();
    if (token) copyToken(token);
}

function regenerateToken(ids) {
    if (!confirm('<?php _e("Are you sure? The old token will stop working immediately.") ?>')) return;
    
    $.post('<?php echo base_url("api_automation/regenerate_token") ?>', {
        ids: ids,
        csrf: csrf
    }, function(result) {
        if (typeof result === 'string') {
            try { result = JSON.parse(result); } catch(e) {}
        }
        if (result.status === 'success' && result.data && result.data.token) {
            document.getElementById('newTokenValue').textContent = result.data.token;
            document.getElementById('newTokenAlert').classList.remove('d-none');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            if (typeof Core !== 'undefined') {
                Core.notify(result.message || 'Token regenerated', 'success');
            }
        }
    }, 'json');
}

function revokeToken(ids) {
    if (!confirm('<?php _e("Are you sure you want to revoke this token? This cannot be undone.") ?>')) return;
    
    $.post('<?php echo base_url("api_automation/revoke_token") ?>', {
        ids: ids,
        csrf: csrf
    }, function(result) {
        if (typeof result === 'string') {
            try { result = JSON.parse(result); } catch(e) {}
        }
        if (result.status === 'success') {
            if (typeof Core !== 'undefined') {
                Core.notify(result.message || 'Token revoked', 'success');
            }
            setTimeout(function() { location.reload(); }, 1000);
        }
    }, 'json');
}
</script>
