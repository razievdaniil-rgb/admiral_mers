<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli') {http_response_code(404);exit;}
require __DIR__.'/app.php';
$command=$argv[1]??'';
if($command==='check'){
    foreach(['pdo','pdo_mysql','gd','fileinfo','zip'] as $extension)if(!extension_loaded($extension))throw new RuntimeException("Required extension: $extension");
    if(!function_exists('imagewebp'))throw new RuntimeException('GD WebP support required');
    if(PHP_VERSION_ID<80300)throw new RuntimeException('PHP 8.3+ required');
    db()->query('SELECT 1');echo "Hosting requirements OK\n";exit;
}
if($command==='install'){
    foreach(explode(';',file_get_contents(__DIR__.'/schema.sql')) as $statement)if(trim($statement))db()->exec($statement);
    $mysql=db()->getAttribute(PDO::ATTR_DRIVER_NAME)==='mysql';
    $columns=query($mysql?'SHOW COLUMNS FROM documents':'PRAGMA table_info(documents)')->fetchAll();
    if(!in_array('published_slug',array_column($columns,$mysql?'Field':'name'),true)){
        db()->exec('ALTER TABLE documents ADD COLUMN published_slug VARCHAR(160) NULL');
        db()->exec('CREATE UNIQUE INDEX documents_published_slug ON documents(published_slug)');
        foreach(query("SELECT id,published FROM documents WHERE id LIKE 'news:%' AND published IS NOT NULL")->fetchAll() as $row)query('UPDATE documents SET published_slug=? WHERE id=?',[decode($row['published'])['slug'],$row['id']]);
    }
    if(!query("SELECT id FROM documents WHERE id='content'")->fetch()){
        $initial=encode(seed()['content']);query('INSERT INTO documents(id,draft,published,revision,updated_at) VALUES(?,?,?,?,?)',['content',$initial,$initial,1,gmdate('c')]);
        query('INSERT INTO versions(entity,revision,body,created_at) VALUES(?,?,?,?)',['content',1,$initial,gmdate('c')]);
    }echo "Database initialized. Set administrator with admin command.\n";exit;
}
if($command==='admin'){
    $username=$argv[2]??'admin';
    if(!preg_match('/^[a-zA-Z0-9_.-]{3,80}$/D',$username))throw new RuntimeException('Invalid username');
    fwrite(STDERR,"Enter a new password on stdin (at least 14 characters). Do not pass it as an argument.\n");
    $password=rtrim(fgets(STDIN)?:'',"\r\n");if(strlen($password)<14||strlen($password)>500)throw new RuntimeException('Password must have 14–500 bytes');
    $hash=password_hash($password,PASSWORD_DEFAULT);$generation=bin2hex(random_bytes(16));
    db()->beginTransaction();query('DELETE FROM admins WHERE id=1');query('INSERT INTO admins(id,username,password,generation) VALUES(1,?,?,?)',[$username,$hash,$generation]);db()->commit();echo "Administrator saved; existing sessions invalidated.\n";exit;
}
if($command==='backup'){
    $storage=config()['storage'];if(!is_dir($storage))mkdir($storage,0700,true);
    $stamp=gmdate('Ymd-His').'-'.bin2hex(random_bytes(3));$prefix=($argv[2]??'')==='--keep'?'snapshot':'backup';$target="$storage/$prefix-$stamp.zip";$zip=new ZipArchive();
    if($zip->open($target,ZipArchive::CREATE|ZipArchive::EXCL)!==true)throw new RuntimeException('Cannot open backup');
    // Consistent logical database export, including session generation and login throttles.
    db()->beginTransaction();$data=[];foreach(['admins','documents','versions','media','login_attempts'] as $table)$data[$table]=query("SELECT * FROM $table")->fetchAll();db()->commit();
    $zip->addFromString('database.json',encode($data));$zip->addFromString('seed.json',file_get_contents(__DIR__.'/seed.json'));
    if(is_dir(config()['uploads']))foreach(new DirectoryIterator(config()['uploads']) as $file)if($file->isFile()&&preg_match('/^[a-f0-9]{32}(-preview)?\.webp$/D',$file->getFilename()))$zip->addFile($file->getPathname(),'uploads/'.$file->getFilename());
    $zip->close();chmod($target,0600);
    if(($argv[2]??'')!=='--keep'){$files=glob("$storage/backup-*.zip");rsort($files);foreach(array_slice($files,7) as $file)unlink($file);}
    echo "$target\n";exit;
}
if($command==='restore'){
    if(($argv[3]??'')!=='--confirm')throw new RuntimeException('Use restore ARCHIVE --confirm on the intended database only, after a fresh backup');
    $zip=new ZipArchive();if($zip->open($argv[2])!==true)throw new RuntimeException('Invalid archive');
    $data=json_decode($zip->getFromName('database.json'),true,512,JSON_THROW_ON_ERROR);
    $seedData=$zip->getFromName('seed.json');if(!$seedData||!json_decode($seedData,true,512,JSON_THROW_ON_ERROR))throw new RuntimeException('Missing seed manifest');
    foreach(['admins','documents','versions','media','login_attempts'] as $table)if(!isset($data[$table])||!is_array($data[$table]))throw new RuntimeException('Invalid database backup');
    $uploads=config()['uploads'];if(!is_dir($uploads))mkdir($uploads,0750,true);
    for($i=0;$i<$zip->numFiles;$i++){$name=$zip->getNameIndex($i);if(preg_match('#^uploads/([a-f0-9]{32}(?:-preview)?\.webp)$#D',$name,$m))file_put_contents($uploads.'/'.$m[1],$zip->getFromIndex($i));}
    db()->beginTransaction();
    try{foreach(['admins','documents','versions','media','login_attempts'] as $table){query("DELETE FROM $table");foreach($data[$table] as $row){$columns=array_keys($row);foreach($columns as $column)if(!preg_match('/^[a-z_]+$/D',$column))throw new RuntimeException('Invalid column');query("INSERT INTO $table (".implode(',',$columns).') VALUES('.implode(',',array_fill(0,count($row),'?')).')',array_values($row));}}query('UPDATE admins SET generation=? WHERE id=1',[bin2hex(random_bytes(16))]);db()->commit();}catch(Throwable $e){db()->rollBack();throw $e;}
    file_put_contents(__DIR__.'/seed.json',$seedData);echo "Backup restored; log in again.\n";exit;
}
fwrite(STDERR,"Commands: check, install, admin USERNAME, backup [--keep], restore FILE --confirm\n");exit(1);
