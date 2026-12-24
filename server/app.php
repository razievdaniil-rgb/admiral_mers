<?php
declare(strict_types=1);

final class ApiError extends RuntimeException {
    public function __construct(public int $status, string $message) { parent::__construct($message); }
}
function config(): array {
    static $config;
    if (!$config) {
        $file = getenv('CMS_CONFIG') ?: __DIR__ . '/config.local.php';
        if (!is_file($file)) throw new ApiError(503, 'Сервер ещё не настроен.');
        $config = require $file;
    }
    return $config;
}
function db(): PDO {
    static $db;
    if (!$db) {
        $c = config();
        $db = new PDO($c['dsn'], $c['user'] ?? null, $c['password'] ?? null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
        if (str_starts_with($c['dsn'], 'sqlite:')) $db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    }
    return $db;
}
function query(string $sql, array $params = []): PDOStatement { $q = db()->prepare($sql); $q->execute($params); return $q; }
function seed(): array { static $seed; return $seed ??= json_decode(file_get_contents(__DIR__ . '/seed.json'), true, 512, JSON_THROW_ON_ERROR); }
function encode(mixed $value): string { return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR); }
function decode(?string $value): mixed { return $value === null ? null : json_decode($value, true, 512, JSON_THROW_ON_ERROR); }
function fail(int $status, string $message): never { throw new ApiError($status, $message); }
function send(mixed $value, int $status = 200): never { http_response_code($status); echo encode($value); exit; }
function input(): array {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 2_000_000) fail(413, 'Слишком большой запрос.');
    if (!str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) fail(415, 'Ожидается JSON.');
    try { $data = json_decode(file_get_contents('php://input'), true, 64, JSON_THROW_ON_ERROR); } catch (JsonException) { fail(422, 'Некорректный JSON.'); }
    if (!is_array($data)) fail(422, 'Некорректный запрос.');
    return $data;
}
function stringValue(mixed $value, int $max = 20000, bool $required = false): string {
    if (!is_string($value) || strlen($value) > $max || !preg_match('//u', $value) || ($required && trim($value) === '')) fail(422, 'Проверьте заполнение текстовых полей.');
    return $value;
}
function safeUrl(string $value, bool $video = false): bool {
    if ($value === '') return true;
    $url = parse_url($value);
    if (!$url || !in_array($url['scheme'] ?? '', ['https'], true) || empty($url['host']) || isset($url['user']) || isset($url['pass'])) return false;
    if (!$video) return true;
    return (bool)preg_match('/(^|\.)(youtube\.com|youtu\.be|rutube\.ru|vk\.com|vkvideo\.ru|vimeo\.com)$/i', $url['host']);
}
function mediaPath(mixed $path): string {
    $path = stringValue($path, 500);
    if ($path === '') return '';
    $seed = seed()['content'];
    $known = array_keys($seed['images']);
    foreach ($seed['galleries'] as $gallery) foreach ($gallery as $photo) { $known[] = $photo['src']; $known[] = $photo['preview']; }
    if (in_array($path, $known, true)) return $path;
    if (!preg_match('#^/uploads/[a-f0-9]{32}(?:-preview)?\.webp$#D', $path)) fail(422, 'Выберите изображение из медиатеки.');
    if (!query('SELECT id FROM media WHERE src=? OR preview=?', [$path, $path])->fetch()) fail(422, 'Изображение не найдено.');
    return $path;
}
function validateContent(array $data): array {
    $base = seed()['content'];
    foreach (['texts','prices','images','galleries'] as $section) {
        if (!isset($data[$section]) || !is_array($data[$section])) fail(422, 'Неполный набор содержимого.');
        $expected = array_keys($base[$section]); $actual = array_keys($data[$section]); sort($expected); sort($actual);
        if ($actual !== $expected) fail(422, 'Нельзя менять структуру разделов или идентификаторы.');
    }
    foreach ($base['texts'] as $id => $initial) {
        $value = stringValue($data['texts'][$id]);
        if (str_starts_with($initial, 'https://') && !safeUrl($value)) fail(422, 'Контактная ссылка должна начинаться с https://.');
        preg_match_all('/\{\{price:([a-z0-9-]+)\}\}/', $initial, $before);
        preg_match_all('/\{\{price:([a-z0-9-]+)\}\}/', $value, $after);
        sort($before[1]); sort($after[1]);
        if ($before[1] !== $after[1]) fail(422, 'Сохраните вставку цены {{price:…}} в тексте.');
        if ($id === 'contacts.phone' && !preg_match('/^\+?[0-9 ()-]{7,30}$/D', $value)) fail(422, 'Проверьте номер телефона.');
    }
    foreach ($data['prices'] as $key => $work) {
        if (!is_array($work)) fail(422, 'Проверьте прайс.');
        stringValue($work['name'] ?? null, 500, true);
        if (!is_int($work['price'] ?? null) || $work['price'] < 0 || $work['price'] > 100_000_000) fail(422, '«'.$work['name'].'»: введите целую сумму от 0 до 100 000 000 ₽.');
        $data['prices'][$key] = ['name'=>$work['name'],'price'=>$work['price']];
    }
    foreach ($data['images'] as $image) { mediaPath($image['src'] ?? null); stringValue($image['alt'] ?? null, 1000); }
    foreach ($data['galleries'] as $photos) {
        if (!is_array($photos) || count($photos) < 1 || count($photos) > 100) fail(422, 'В галерее должно быть от 1 до 100 фотографий.');
        foreach ($photos as $photo) {
            if (!in_array($photo['name'] ?? '', ['Фасад','Ремзона','Приёмка'], true)) fail(422, 'Выберите категорию фотографии.');
            mediaPath($photo['src'] ?? null); mediaPath($photo['preview'] ?? null); stringValue($photo['alt'] ?? null, 1000, true);
        }
    }
    return array_intersect_key($data, $base);
}
function validateNews(array $data, bool $publishing = false): array {
    $news = [];
    foreach (['title'=>250,'slug'=>160,'date'=>10,'cover'=>500,'coverAlt'=>1000,'video'=>1000] as $key=>$limit) $news[$key] = stringValue($data[$key] ?? '', $limit, $publishing && in_array($key,['title','slug','date','cover','coverAlt'],true));
    if ($news['slug'] !== '' && !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $news['slug'])) fail(422, 'Адрес новости: латинские буквы, цифры и дефисы.');
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $news['date']);
    if (!$date || $date->format('Y-m-d') !== $news['date']) fail(422, 'Укажите дату новости.');
    mediaPath($news['cover']);
    if (!safeUrl($news['video'], true)) fail(422, 'Укажите HTTPS-ссылку на YouTube, Rutube, VK Видео или Vimeo.');
    if (!is_array($data['blocks'] ?? null) || count($data['blocks']) > 200) fail(422, 'Проверьте текст новости.');
    $news['seoTitle']=stringValue($data['seoTitle']??'',500);
    $news['seoDescription']=stringValue($data['seoDescription']??'',2000);
    $news['blocks'] = [];
    foreach ($data['blocks'] as $block) {
        if (!in_array($block['type'] ?? '', ['paragraph','heading','list','quote'],true)) fail(422, 'Неподдерживаемый тип текстового блока.');
        $news['blocks'][] = ['type'=>$block['type'],'text'=>stringValue($block['text'] ?? null)];
    }
    if ($publishing && !array_filter($news['blocks'], fn($b)=>trim($b['text']) !== '')) fail(422, 'Добавьте текст новости.');
    if (!is_array($data['gallery'] ?? null) || count($data['gallery']) > 30) fail(422, 'В новости можно разместить до 30 фото.');
    $news['gallery'] = [];
    foreach ($data['gallery'] as $photo) $news['gallery'][] = ['src'=>mediaPath($photo['src'] ?? null), 'alt'=>stringValue($photo['alt'] ?? null,1000,true)];
    return $news;
}
function sessionBoot(): void {
    $c = config();
    if (!$c['development'] && (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off')) fail(400, 'Админка доступна только по HTTPS.');
    ini_set('session.use_strict_mode','1'); ini_set('session.use_only_cookies','1');
    session_name('admiral_admin');
    session_set_cookie_params(['lifetime'=>0,'path'=>'/','secure'=>!$c['development'],'httponly'=>true,'samesite'=>'Strict']);
    session_start();
    if (!isset($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $now = time();
    if (isset($_SESSION['admin']) && ($now-($_SESSION['last']??0)>1800 || $now-($_SESSION['since']??0)>28800)) unset($_SESSION['admin']);
    if (isset($_SESSION['admin'])) {
        $admin = query('SELECT id,username,generation,role FROM admins WHERE id=?', [$_SESSION['userId'] ?? 1])->fetch();
        if (!$admin || $admin['generation'] !== $_SESSION['generation']) unset($_SESSION['admin']);
        else { $_SESSION['last'] = $now; $_SESSION['userId'] = (int)$admin['id']; $_SESSION['role'] = $admin['role']; $_SESSION['username'] = $admin['username']; }
    }
}
function csrf(): void {
    if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) fail(403, 'Обновите страницу и повторите действие.');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && $origin !== rtrim(config()['origin'],'/')) fail(403, 'Недопустимый источник запроса.');
}
require_once __DIR__.'/seo.php';
require_once __DIR__.'/accounting.php';
function document(string $id): array {
    $row = query('SELECT * FROM documents WHERE id=?',[$id])->fetch();
    if (!$row) fail(404, 'Запись не найдена.');
    $versions = query('SELECT revision,created_at FROM versions WHERE entity=? ORDER BY revision DESC',[$id])->fetchAll();
    return ['id'=>$id,'revision'=>(int)$row['revision'],'draft'=>decode($row['draft']),'published'=>decode($row['published']),'history'=>$versions];
}
function writeDocument(string $id, array $body): array {
    $action = $body['action'] ?? 'save';
    if (!in_array($action,['save','publish','unpublish','restore'],true)) fail(422,'Неизвестное действие.');
    db()->beginTransaction();
    try {
        $row = query('SELECT * FROM documents WHERE id=?' . (db()->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql'?' FOR UPDATE':''),[$id])->fetch();
        if (!$row) fail(404,'Запись не найдена.');
        if (($body['revision']??null) !== (int)$row['revision']) fail(409,'Запись изменена в другой вкладке. Скопируйте свои изменения и загрузите свежую версию.');
        $draft = decode($row['draft']); $published = decode($row['published']); $revision = (int)$row['revision']+1;
        if ($action === 'save') $draft = $id==='seo'?validateSeo($body['data']??[]):($id==='content'?validateContent($body['data']??[]):validateNews($body['data']??[]));
        if ($action === 'restore') {
            $version = query('SELECT body FROM versions WHERE entity=? AND revision=?',[$id,$body['version']??0])->fetch();
            if (!$version) fail(404,'Версия не найдена.');
            $draft = decode($version['body']);
        }
        if ($action === 'publish') {
            $draft = $id==='seo'?validateSeo($draft):($id==='content'?validateContent($draft):validateNews($draft,true));
            $published = $draft;
            if (str_starts_with($id,'news:')) {
                foreach (query("SELECT id,published FROM documents WHERE id LIKE 'news:%' AND id<>?",[$id])->fetchAll() as $other) if (($p=decode($other['published'])) && $p['slug']===$published['slug']) fail(409,'Адрес новости уже используется.');
            }
            query('INSERT INTO versions(entity,revision,body,created_at) VALUES(?,?,?,?)',[$id,$revision,encode($published),gmdate('c')]);
            $old=query('SELECT revision FROM versions WHERE entity=? ORDER BY revision DESC',[$id])->fetchAll();
            foreach(array_slice($old,10) as $v)query('DELETE FROM versions WHERE entity=? AND revision=?',[$id,$v['revision']]);
        }
        if ($action==='unpublish') { if(in_array($id,['content','seo'],true))fail(422,'Основное содержимое нельзя снять с публикации.'); $published=null; }
        query('UPDATE documents SET draft=?,published=?,published_slug=?,revision=?,updated_at=? WHERE id=? AND revision=?',[encode($draft),$published===null?null:encode($published),!str_starts_with($id,'news:')||$published===null?null:$published['slug'],$revision,gmdate('c'),$id,$row['revision']]);
        db()->commit();
    } catch (Throwable $e) { if(db()->inTransaction())db()->rollBack(); if($e instanceof PDOException && (string)$e->getCode()==='23000')fail(409,'Адрес новости уже используется.'); throw $e; }
    return document($id);
}
function upload(): array {
    $file = $_FILES['file'] ?? null;
    if (!$file || $file['error'] !== UPLOAD_ERR_OK || $file['size']>10*1024*1024) fail(422,'Выберите JPEG, PNG или WebP размером до 10 МБ.');
    $info = @getimagesize($file['tmp_name']);
    if (!$info || !in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP],true) || $info[0]*$info[1]>12_000_000) fail(422,'Изображение должно быть JPEG, PNG или WebP, до 12 мегапикселей.');
    $loader=[IMAGETYPE_JPEG=>'imagecreatefromjpeg',IMAGETYPE_PNG=>'imagecreatefrompng',IMAGETYPE_WEBP=>'imagecreatefromwebp'][$info[2]];
    $image=@$loader($file['tmp_name']); if(!$image)fail(422,'Не удалось прочитать изображение.');
    if($info[2]===IMAGETYPE_JPEG && function_exists('exif_read_data')){
        $orientation=@exif_read_data($file['tmp_name'])['Orientation']??1;
        if(in_array($orientation,[2,4,5,7],true))imageflip($image,IMG_FLIP_HORIZONTAL);
        $angle=match($orientation){3,4=>180,5,6=>-90,7,8=>90,default=>0};
        if($angle){$rotated=imagerotate($image,$angle,0);imagedestroy($image);$image=$rotated;}
    }
    $id=bin2hex(random_bytes(16)); $dir=config()['uploads']; if(!is_dir($dir))mkdir($dir,0750,true);
    foreach([''=>[1600,1200],'-preview'=>[680,510]] as $suffix=>$bounds){
        $ratio=min(1,$bounds[0]/imagesx($image),$bounds[1]/imagesy($image));
        $out=imagecreatetruecolor(max(1,(int)(imagesx($image)*$ratio)),max(1,(int)(imagesy($image)*$ratio)));
        imagealphablending($out,false);imagesavealpha($out,true);imagecopyresampled($out,$image,0,0,0,0,imagesx($out),imagesy($out),imagesx($image),imagesy($image));
        if(!imagewebp($out,"$dir/$id$suffix.webp",85))throw new RuntimeException('Image write failed');imagedestroy($out);
    }imagedestroy($image);
    $src="/uploads/$id.webp";$preview="/uploads/$id-preview.webp";
    query('INSERT INTO media(id,src,preview,name,created_at) VALUES(?,?,?,?,?)',[$id,$src,$preview,substr(basename($file['name']),0,200),gmdate('c')]);
    return ['id'=>$id,'src'=>$src,'preview'=>$preview,'name'=>basename($file['name'])];
}
function api(): never {
    header('Content-Type: application/json; charset=utf-8');header('X-Content-Type-Options: nosniff');header('Cache-Control: no-store');header('X-Frame-Options: DENY');
    $path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);$method=$_SERVER['REQUEST_METHOD'];
    if($method==='GET' && $path==='/api/content'){
        $row=query("SELECT published,revision FROM documents WHERE id='content'")->fetch();if(!$row||!$row['published'])fail(503,'Содержимое пока не опубликовано.');
        header('Cache-Control: no-cache');$etag='"'.hash('sha256',$row['published']).'"';header('ETag: '.$etag);
        if(($_SERVER['HTTP_IF_NONE_MATCH']??'')===$etag){http_response_code(304);exit;}
        send(decode($row['published']));
    }
    if($method==='GET' && preg_match('#^/api/news(?:/([a-z0-9-]+))?$#D',$path,$matches)){
        $items=[];foreach(query("SELECT id,published FROM documents WHERE id LIKE 'news:%' AND published IS NOT NULL")->fetchAll() as $row){$n=decode($row['published']);$n['id']=substr($row['id'],5);$items[]=$n;}
        usort($items,fn($a,$b)=>strcmp($b['date'],$a['date'])?:strcmp($a['id'],$b['id']));
        if(isset($matches[1])){foreach($items as $item)if($item['slug']===$matches[1])send($item);fail(404,'Новость не найдена.');}
        $page=max(1,(int)($_GET['page']??1));$limit=9;
        $summaries=array_map(fn($n)=>array_intersect_key($n,array_flip(['id','slug','title','date','cover','coverAlt'])),$items);
        send(['items'=>array_slice($summaries,($page-1)*$limit,$limit),'total'=>count($items),'page'=>$page,'pages'=>(int)ceil(count($items)/$limit)]);
    }
    if($path==='/api/seo' && $method==='GET')send(publishedSeo());
    sessionBoot();
    if($method!=='GET')csrf();
    if($path==='/api/session' && $method==='GET')send(['authenticated'=>isset($_SESSION['admin']),'csrf'=>$_SESSION['csrf'],'role'=>isset($_SESSION['admin'])?$_SESSION['role']:null,'username'=>isset($_SESSION['admin'])?$_SESSION['username']:null]);
    if($path==='/api/login' && $method==='POST'){
        $body=input();$ip=hash('sha256',$_SERVER['REMOTE_ADDR']??'unknown');$now=time();
        $attempt=query('SELECT * FROM login_attempts WHERE id=?',[$ip])->fetch();
        if($attempt && (int)$attempt['expires']>$now && (int)$attempt['attempts']>=6)fail(429,'Слишком много попыток. Попробуйте через 15 минут.');
        $admin=query('SELECT * FROM admins WHERE username=?',[stringValue($body['username']??'',200)])->fetch();
        $valid=password_verify(stringValue($body['password']??'',500),$admin['password']??'$2y$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy');
        if(!$admin||!$valid||!hash_equals($admin['username'],stringValue($body['username']??'',200))){
            if(!$attempt){try{query('INSERT INTO login_attempts(id,attempts,expires) VALUES(?,1,?)',[$ip,$now+900]);}catch(PDOException){query('UPDATE login_attempts SET attempts=attempts+1 WHERE id=?',[$ip]);}}
            elseif((int)$attempt['expires']<=$now)query('UPDATE login_attempts SET attempts=1,expires=? WHERE id=?',[$now+900,$ip]);
            else query('UPDATE login_attempts SET attempts=attempts+1 WHERE id=?',[$ip]);
            fail(401,'Неверный логин или пароль.');
        }
        query('DELETE FROM login_attempts WHERE id=?',[$ip]);session_regenerate_id(true);
        $_SESSION=['admin'=>true,'userId'=>(int)$admin['id'],'role'=>$admin['role'],'username'=>$admin['username'],'generation'=>$admin['generation'],'csrf'=>bin2hex(random_bytes(32)),'since'=>$now,'last'=>$now];send(['csrf'=>$_SESSION['csrf'],'authenticated'=>true,'role'=>$admin['role'],'username'=>$admin['username']]);
    }
    if(!isset($_SESSION['admin']))fail(401,'Войдите в админку.');
    if($path==='/api/logout' && $method==='POST'){$_SESSION=[];session_destroy();send(['ok'=>true]);}
    if(str_starts_with($path,'/api/accounting')) {
        requireRole(['superadmin','accountant']);
        accountingApi($path,$method);
    }
    requireRole(['superadmin','admin']);
    if($path==='/api/manifest' && $method==='GET')send(seed()['manifest']);
    if($path==='/api/preview' && $method==='GET'){
        $entity=$_GET['entity']??'content';if(!in_array($entity,['content','seo'],true)&&!preg_match('/^news:[a-f0-9]{32}$/D',$entity))fail(404,'Запись не найдена.');
        $published=document('content')['published'];$draft=document($entity)['draft'];send(['content'=>$entity==='content'?$draft:$published,'news'=>str_starts_with($entity,'news:')?$draft:null,'seo'=>$entity==='seo'?$draft:null]);
    }
    if($path==='/api/media'){
        if($method==='GET')send(query('SELECT * FROM media ORDER BY created_at DESC LIMIT 500')->fetchAll());
        if($method==='POST')send(upload(),201);
    }
    if($path==='/api/admin/news'){
        if($method==='GET')send(array_map(fn($r)=>['id'=>$r['id'],'draft'=>decode($r['draft']),'published'=>decode($r['published']),'revision'=>(int)$r['revision']],query("SELECT * FROM documents WHERE id LIKE 'news:%' ORDER BY updated_at DESC")->fetchAll()));
        if($method==='POST'){
            input();$id='news:'.bin2hex(random_bytes(16));$draft=['title'=>'','slug'=>'','date'=>gmdate('Y-m-d'),'cover'=>'','coverAlt'=>'','blocks'=>[['type'=>'paragraph','text'=>'']],'gallery'=>[],'video'=>''];
            query('INSERT INTO documents(id,draft,published,revision,updated_at) VALUES(?,?,NULL,1,?)',[$id,encode($draft),gmdate('c')]);send(document($id),201);
        }
    }
    if($path==='/api/documents/seo'){
        seoDocument();
        if($method==='GET')send(document('seo'));
        if($method==='POST')send(writeDocument('seo',input()));
    }
    if(preg_match('#^/api/documents/(content|news:[a-f0-9]{32})$#D',$path,$m)){
        if($method==='GET')send(document($m[1]));
        if($method==='POST')send(writeDocument($m[1],input()));
    }
    fail(404,'Адрес не найден.');
}
if (!defined('CMS_LIBRARY') && (PHP_SAPI !== 'cli' || defined('CMS_RUN_HTTP'))) {
    try { api(); } catch(ApiError $e){send(['error'=>$e->getMessage()],$e->status);}catch(Throwable $e){error_log((string)$e);send(['error'=>'Ошибка сервера. Изменения не опубликованы.'],500);}
}
