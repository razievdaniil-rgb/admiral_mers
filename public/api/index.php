<?php
define('CMS_RUN_HTTP', true);
$production = dirname(__DIR__, 2) . '/private/app.php';
require is_file($production) ? $production : dirname(__DIR__, 2) . '/server/app.php';
