<?php
// Local PHP development router only; not included in production web root.
$root=getenv('CMS_WEBROOT')?:dirname(__DIR__).'/dist';
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
if(str_starts_with($path,'/api/')){define('CMS_RUN_HTTP',true);require __DIR__.'/app.php';return true;}
if(preg_match('#^/uploads/([a-f0-9]{32}(?:-preview)?\.webp)$#D',$path,$m)){
    require_once __DIR__.'/app.php';$image=config()['uploads'].'/'.$m[1];
    if(is_file($image)){header('Content-Type: image/webp');header('X-Content-Type-Options: nosniff');readfile($image);return true;}
    http_response_code(404);return true;
}
$file=realpath($root.$path);
if($file&&str_starts_with($file,realpath($root).DIRECTORY_SEPARATOR)&&is_file($file))return false;
if($path==='/admin'||$path==='/admin/'){readfile($root.'/admin/index.html');return true;}
if($path==='/'){readfile($root.'/index.html');return true;}
http_response_code(404);echo 'Not found';
