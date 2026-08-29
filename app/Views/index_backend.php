<!DOCTYPE html>
<html lang="en" dir="<?php _ec(request_service("language")->dir) ?>"
    data-theme="<?php _ec(get_option("theme_color", "light")) ?>">

<head>
    <base href="">
    <!-- Early theme application to prevent flash of wrong theme -->
    <script>
    (function(){
        var t = 'light';
        document.documentElement.setAttribute('data-theme', t);
        if (t === 'dark') {
            document.documentElement.classList.add('dark', 'dl-dark'); // Add to HTML immediately
            // Body hasn't rendered yet, but when it does, it will inherit or we can use CSS on HTML
            document.write('<style>body { visibility: hidden; opacity: 0; }</style>');
            document.addEventListener('DOMContentLoaded', function() {
                document.body.classList.add('dark', 'dl-dark');
                document.body.classList.remove('dl-light');
                document.body.style.visibility = '';
                document.body.style.opacity = '';
            });
        }/*else{
            document.documentElement.classList.add('light', 'dl-light'); // Add to HTML immediately
            // Body hasn't rendered yet, but when it does, it will inherit or we can use CSS on HTML
            document.write('<style>body { visibility: hidden; opacity: 0; }</style>');
            document.addEventListener('DOMContentLoaded', function() {
                document.body.classList.add('light', 'dl-light');
                document.body.classList.remove('dl-dark');
                document.body.style.visibility = '';
                document.body.style.opacity = '';
            });
        }*/
    })();
    </script>
    <meta charset="utf-8" />
    <title><?php _e($title) ?></title>
    <meta name="description" content="<?php _e(get_option("website_description", "")) ?>" />
    <meta name="keywords" content="<?php _e(get_option("website_description", "")) ?>" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="shortcut icon" href="<?php _ec(get_option("website_favicon", base_url("assets/img/favicon.svg"))) ?>" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/fonts/fontawesome/css/all.min.css" rel="stylesheet"
        type="text/css" />
    <link href="https://cdn.jsdelivr.net/gh/hung1001/font-awesome-pro@4cac1a6/css/all.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/fonts/icomoon/icomoon.css" rel="stylesheet" type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/fonts/flags/flag-icon.css" rel="stylesheet" type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/bootstrap/css/bootstrap.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/pagination/pagination.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/izitoast/izitoast.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/webui-popover/webui-popover.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery-ui/jquery-ui.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/datetimepicker/timepicker-addon.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/emojionearea/emojionearea.min.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/tagsinput/bootstrap-tagsinput.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/owlcarousel/owl.carousel.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/owlcarousel/owl.theme.default.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/daterangepicker/daterangepicker.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/fancybox/jquery.fancybox.min.css" rel="stylesheet"
        type="text/css">
    </link>
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/minicolors/jquery.minicolors.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/select2/css/select2.css" rel="stylesheet"
        type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/plugins/monthly/monthly.css" rel="stylesheet" type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/css/animate.min.css" rel="stylesheet" type="text/css" />
    <link href="<?php _ec(get_theme_url()) ?>Assets/css/style.css" rel="stylesheet" type="text/css" />
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery/jquery.min.js"></script>
    <?php _ec(load_files("css")); ?>
    <?php _ec(add_script_to_header()) ?>
    
    <!-- Google Fonts: Inter (Modern SaaS typography) -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
    
    <!-- DelyntroBot Design System v2.0 -->
    <link href="<?php _ec(get_theme_url()) ?>Assets/css/delyntro-design-system.css" rel="stylesheet" type="text/css" />
    
    <!-- Critical Fix for Sidebar Dropdown in Light Mode -->
    <style>
    /* Ensure sidebar dropdown menus are visible when toggled open */
    .sidebar .menu-sub.menu-sub-accordion.show,
    .sidebar .nav-item.menu-open > .menu-sub.menu-sub-accordion {
        display: block !important;
        max-height: none !important;
        height: auto !important;
        opacity: 1 !important;
        overflow: visible !important;
        visibility: visible !important;
    }
    
    /* Light mode specific overrides */
    body.dl-light .sidebar .menu-sub.menu-sub-accordion.show,
    body.dl-light .sidebar .nav-item.menu-open > .menu-sub.menu-sub-accordion {
        display: block !important;
        max-height: none !important;
        height: auto !important;
        opacity: 1 !important;
        overflow: visible !important;
        visibility: visible !important;
    }
    </style>
</head>

<body
    class="<?php _ec(get_option("sidebar_type", "sidebar-small")) ?> <?php _ec(get_option("theme_color", "light")) ?>">
    <div class="loading">
        <div class="loading-icon">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
        </div>
    </div>

    <?php _ec($this->include('Backend\Stackmin\Views\header'), false) ?>

    <div class="d-flex h-100">
        <?php _ec($this->include('Backend\Stackmin\Views\sidebar'), false) ?>
        <?php _ec($this->renderSection('content'), false) ?>
    </div>

    <div class="sidebar-popover"></div>

    <?php _ec(add_script_to_footer()) ?>
    <script src="https://code.highcharts.com/highcharts.js"></script>
    <script src="https://code.highcharts.com/maps/modules/map.js"></script>
    <script src="https://code.highcharts.com/mapdata/custom/world.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/tinymce/tinymce.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/bootstrap/js/bootstrap.bundle.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/nicescroll/nicescroll.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/izitoast/izitoast.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/pagination/pagination.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/webui-popover/webui-popover.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery-ui/jquery-ui.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/datetimepicker/timepicker-addon.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/emojionearea/emojionearea.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/tagsinput/bootstrap-tagsinput.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/owlcarousel/owl.carousel.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/daterangepicker/moment.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/daterangepicker/daterangepicker.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/fancybox/jquery.fancybox.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/minicolors/jquery.minicolors.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/select2/js/select2.full.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery.md5/jquery.md5.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/monthly/monthly.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery-ace/ace/ace.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery-ace/jquery-ace.min.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery-ace/ace/mode-php.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/plugins/jquery-ace/ace/theme-monokai.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/js/layout.js"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/js/core.js?v=10.5"></script>
    <script src="<?php _ec(get_theme_url()) ?>Assets/js/fast-navigation.js?v=<?php _ec(filemtime(FCPATH . 'inc/themes/backend/Stackmin/Assets/js/fast-navigation.js')) ?>"></script>
    <?php _ec(load_files("js")); ?>
    
    <!-- AI Particles Canvas (dark mode only, no interaction) -->
    <canvas id="aiParticles" style="position:fixed;inset:0;pointer-events:none;z-index:0;opacity:0;transition:opacity .5s ease;"></canvas>
    <style>
    [data-theme="dark"] #aiParticles,
    body.dark #aiParticles { opacity: 1; }
    </style>

    <!-- DelyntroBot UI Animations (isolated, no business logic) -->
    <script src="<?php _ec(get_theme_url()) ?>Assets/js/delyntro-animations.js"></script>
    
    <!-- DelyntroBot AI Effects: Particles, Adaptive Colors, Auto Theme -->
    <script src="<?php _ec(get_theme_url()) ?>Assets/js/delyntro-ai-effects.js"></script>

</body>

</html>
