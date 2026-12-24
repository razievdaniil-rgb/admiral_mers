<?php
declare(strict_types=1);
define('CMS_LIBRARY',true);
require dirname(__DIR__).'/private/app.php';
try { servePublic(); }
catch(Throwable $e){error_log((string)$e);http_response_code(503);header('Retry-After: 60');echo 'Сайт временно недоступен. Попробуйте обновить страницу позже.';}
