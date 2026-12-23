<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
$argv=[__FILE__,'backup'];
require __DIR__.'/cli.php';
