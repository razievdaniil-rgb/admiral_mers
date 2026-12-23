<?php
declare(strict_types=1);
function siteCatalog(): array { static $catalog; return $catalog ??= json_decode(file_get_contents(__DIR__.'/routes.json'),true,512,JSON_THROW_ON_ERROR); }
function defaultSeo(): array { return array_fill_keys(array_column(siteCatalog()['routes'],'path'),['title'=>'','description'=>'']); }
function initialSeo(): array {
    $values=defaultSeo();$row=query("SELECT published FROM documents WHERE id='content'")->fetch();$texts=$row&&$row['published']?decode($row['published'])['texts']:[];
    if(!empty($texts['site.description']))$values['/']['description']=$texts['site.description'];
    if(!empty($texts['main.71f97060bc']))$values['/']['title']=$texts['main.71f97060bc'].' — ТехЦентр Адмирал';
    return $values;
}
function validateSeo(array $data): array {
    $base=defaultSeo();$expected=array_keys($base);$actual=array_keys($data);sort($expected);sort($actual);
    if($expected!==$actual)fail(422,'Нельзя менять список SEO-страниц.');
    foreach($base as $path=>$_){$entry=$data[$path];if(!is_array($entry))fail(422,'Проверьте SEO-поля.');$base[$path]=['title'=>stringValue($entry['title']??'',500),'description'=>stringValue($entry['description']??'',2000)];}
    return $base;
}
function seoDocument(): array {
    if(!query("SELECT id FROM documents WHERE id='seo'")->fetch()){
        $data=encode(initialSeo());
        try{query('INSERT INTO documents(id,draft,published,revision,updated_at) VALUES(?,?,?,?,?)',['seo',$data,$data,1,gmdate('c')]);}
        catch(PDOException $e){if(!query("SELECT id FROM documents WHERE id='seo'")->fetch())throw $e;}
    }
    return document('seo');
}
function publishedSeo(): array {
    $row=query("SELECT published FROM documents WHERE id='seo'")->fetch();
    return $row&&$row['published']?array_replace(defaultSeo(),decode($row['published'])):initialSeo();
}
function resolveCopy(mixed $value,array $content): mixed {
    if(is_array($value))return array_map(fn($v)=>resolveCopy($v,$content),$value);
    if(!is_string($value))return $value;
    $value=preg_replace_callback('/@@CMS:([^@]+)@@/',fn($m)=>$content['texts'][$m[1]]??seed()['content']['texts'][$m[1]]??'', $value);
    return preg_replace_callback('/\{\{price:([a-z0-9-]+)\}\}/',fn($m)=>isset($content['prices'][$m[1]])?number_format($content['prices'][$m[1]]['price'],0,',',' '):'Уточните стоимость',$value);
}
function sitePath(array $route): string {return $route['path'];}
function canonicalRoute(string $path): ?array {
    foreach(siteCatalog()['routes'] as $route)if($route['path']===$path||rtrim($route['path'],'/')===rtrim($path,'/')||rtrim($route['legacy'],'/')===rtrim($path,'/'))return $route;
    return null;
}
function siteNews(): array {
    $items=[];foreach(query("SELECT published FROM documents WHERE id LIKE 'news:%' AND published IS NOT NULL")->fetchAll() as $row)$items[]=decode($row['published']);
    usort($items,fn($a,$b)=>strcmp($b['date'],$a['date']));return $items;
}
function h(mixed $value): string {return htmlspecialchars((string)$value,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
function listHtml(array $items): string {return '<ul>'.implode('',array_map(fn($s)=>'<li>'.h($s).'</li>',$items)).'</ul>';}
function branchHtml(array $branches): string {
    return implode('',array_map(fn($b)=>'<section><h2>'.h($b['name']).'</h2><p>'.h($b['address']).'</p><p>Ежедневно: 09:00–20:00</p></section>',$branches));
}
function serverBody(array $route,array $content,?array $news=null): string {
    $catalog=resolveCopy(siteCatalog(),$content);$path=$route['path'];$title=$route['label'];$body='';
    if(isset($catalog['legal'][rtrim($path,'/')]))return $catalog['legal'][rtrim($path,'/')];
    if($news){
        $title=$news['title'];$body='<time datetime="'.h($news['date']).'">'.h($news['date']).'</time><img style="max-width:100%;height:auto" src="'.h('/'.ltrim($news['cover'],'/')).'" alt="'.h($news['coverAlt']).'">';
        foreach($news['blocks'] as $block){$tag=match($block['type']){'heading'=>'h2','quote'=>'blockquote',default=>'p'};$body.='<'.$tag.'>'.nl2br(h($block['text'])).'</'.$tag.'>';}
        foreach($news['gallery'] as $photo)$body.='<figure><img style="max-width:100%;height:auto" src="'.h('/'.ltrim($photo['src'],'/')).'" alt="'.h($photo['alt']).'"><figcaption>'.h($photo['alt']).'</figcaption></figure>';
    }elseif(isset($route['id'])){
        $service=current(array_filter($catalog['services'],fn($s)=>$s['id']===$route['id']));$details=$catalog['details'][$route['id']]??[];
        $title=$service['title'];$image=$content['images'][$service['image']]??['src'=>$service['image'],'alt'=>$service['imageAlt']];
        $body='<p>'.h($service['intro']).'</p><img width="720" style="max-width:100%;height:auto" src="'.h('/'.ltrim($image['src'],'/')).'" alt="'.h($image['alt']).'"><h2>Что можем сделать</h2>'.listHtml($service['works']);
        if($details){$body.='<h2>Когда обратиться</h2>'.listHtml($details['symptoms']).'<p>'.h($details['explanation']).'</p><h2>Перед визитом</h2><p>'.h($details['preparation']).'</p>';}
        foreach($service['faq'] as [$q,$a])$body.='<section><h2>'.h($q).'</h2><p>'.h($a).'</p></section>';
        $body.='<p><a href="/services/">Все услуги и цены</a> · <a href="/contacts/">Записаться в техцентр</a></p>';
    }elseif($path==='/news/'){
        foreach(siteNews() as $n)$body.='<article><h2><a href="/news/'.h($n['slug']).'/">'.h($n['title']).'</a></h2><time>'.h($n['date']).'</time></article>';
        if(!$body)$body='<p>Новости и выполненные работы техцентра. Новые материалы появятся после публикации.</p>';
    }elseif($path==='/contacts/'){$body=branchHtml($catalog['branches']);}
    elseif($path==='/services/'||$path==='/'){
        if($path==='/'){$title=resolveCopy('@@CMS:figma-sections.f56ec1c042@@',$content).' Mercedes-Benz';$body='<p>'.h(resolveCopy('@@CMS:figma-sections.780059759f@@',$content)).'</p>';}
        foreach($catalog['services'] as $service){$r=current(array_filter($catalog['routes'],fn($r)=>($r['id']??'')===$service['id']));$body.='<section><h2><a href="'.h($r['path']).'">'.h($service['title']).'</a></h2><p>'.h($service['intro']).'</p></section>';}
        if($path==='/services/'){$body.='<h2>Стоимость работ</h2><p>Цены от, без запчастей и расходных материалов. Итоговую стоимость согласуем до начала ремонта.</p><table><thead><tr><th>Работа</th><th>Цена от, ₽</th></tr></thead><tbody>';foreach($content['prices'] as $work)$body.='<tr><td>'.h($work['name']).'</td><td>'.number_format($work['price'],0,',',' ').'</td></tr>';$body.='</tbody></table>';}
        $body.=branchHtml($catalog['branches']);
    }else{
        $page=$path==='/about/'?'О нас':'Калькулятор ТО';
        $seen=[];foreach($catalog['fields'] as $key=>$field)if($field['page']===$page&&isset($content['texts'][$key])){$value=resolveCopy($content['texts'][$key],$content);if(!isset($seen[$value])&&!str_starts_with($value,'https://')){$body.='<p>'.h($value).'</p>';$seen[$value]=true;}}
        if($path==='/about/')$body.=branchHtml($catalog['branches']);
        if($path==='/maintenance-cost/')$body.='<p>Интерактивный калькулятор работает при включённом JavaScript. Стоимость можно уточнить по телефону.</p><a href="/services/">Прайс-лист</a>';
    }
    return '<article class="container legal-document"><nav aria-label="Хлебные крошки"><a href="/">Главная</a> / '.h($title).'</nav><h1>'.h($title).'</h1>'.$body.'</article>';
}
function localSchema(array $content): array {
    $catalog=resolveCopy(siteCatalog(),$content);$origin=rtrim(config()['origin'],'/');$phone=$content['texts']['contacts.phone']??$catalog['business']['phone'];
    $nodes=[];foreach($catalog['branches'] as $branch)$nodes[]=['@type'=>'AutoRepair','@id'=>$origin.'/contacts/#'.$branch['id'],'name'=>'Техцентр Адмирал — '.$branch['name'],'url'=>$origin.'/contacts/','telephone'=>$phone,'image'=>$origin.'/media/branches/'.($branch['id']==='kiev'?'kiev-facade-1.webp':'hotel-facade-1.webp'),'address'=>['@type'=>'PostalAddress','streetAddress'=>$branch['address'],'addressLocality'=>'Москва','addressCountry'=>'RU'],'geo'=>['@type'=>'GeoCoordinates','latitude'=>$branch['coords'][1],'longitude'=>$branch['coords'][0]],'openingHoursSpecification'=>[['@type'=>'OpeningHoursSpecification','dayOfWeek'=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],'opens'=>'09:00','closes'=>'20:00']]];
    return ['@context'=>'https://schema.org','@graph'=>$nodes];
}
function servePublic(): never {
    header('Content-Type: text/html; charset=utf-8');header('X-Content-Type-Options: nosniff');header('Cache-Control: no-cache');
    $origin=rtrim(config()['origin'],'/');$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);$route=canonicalRoute($path);$news=null;
    if(preg_match('#^/news/([a-z0-9-]+)/?$#D',$path,$m)){foreach(siteNews() as $n)if($n['slug']===$m[1])$news=$n;if($news)$route=['path'=>'/news/'.$news['slug'].'/','label'=>$news['title'],'title'=>($news['seoTitle']??'')?:$news['title'].' — Адмирал','description'=>($news['seoDescription']??'')?:implode('',array_slice(preg_split('//u',$news['blocks'][0]['text']??$news['title'],-1,PREG_SPLIT_NO_EMPTY),0,160))];}
    if($path==='/robots.txt'){header('Content-Type: text/plain; charset=utf-8');echo "User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /*?preview=\nSitemap: $origin/sitemap.xml\n";exit;}
    if($path==='/sitemap.xml'){
        header('Content-Type: application/xml; charset=utf-8');$paths=array_column(siteCatalog()['routes'],'path');foreach(siteNews() as $n)$paths[]='/news/'.$n['slug'].'/';echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';foreach($paths as $p)echo '<url><loc>'.h($origin.$p).'</loc></url>';echo '</urlset>';exit;
    }
    if($route&&$path!==$route['path']){header('Location: '.$route['path'].(empty($_SERVER['QUERY_STRING'])?'':'?'.$_SERVER['QUERY_STRING']),true,301);exit;}
    $row=query("SELECT published FROM documents WHERE id='content'")->fetch();$content=decode($row['published']);
    if(!$route){http_response_code(404);$route=['path'=>$path,'title'=>'Страница не найдена — Адмирал','description'=>'Страница не найдена','label'=>'Страница не найдена'];$body='<article class="container legal-document"><h1>Страница не найдена</h1><a href="/">На главную</a></article>';}
    else $body=serverBody($route,$content,$news);
    $seo=publishedSeo()[$route['path']]??[];$title=trim($seo['title']??'')?:$route['title'];$description=trim($seo['description']??'')?:$route['description'];
    if(isset($_GET['preview']))header('X-Robots-Tag: noindex, nofollow');
    $html=file_get_contents(getenv('CMS_SHELL')?:(is_file(__DIR__.'/site-shell.html')?__DIR__.'/site-shell.html':dirname(__DIR__).'/dist/index.html'));
    $html=preg_replace_callback('#<title>.*?</title>#s',fn()=>'<title>'.h($title).'</title>',$html);
    $html=preg_replace_callback('#<meta\s+name="description"\s+content="[^"]*"\s*/?>#s',fn()=>'<meta name="description" content="'.h($description).'">',$html);
    $canonical=$origin.$route['path'];$head='<link rel="canonical" href="'.h($canonical).'"><meta property="og:title" content="'.h($title).'"><meta property="og:description" content="'.h($description).'"><meta property="og:url" content="'.h($canonical).'"><script type="application/ld+json">'.json_encode(localSchema($content),JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT).'</script>';
    if(http_response_code()===404)$head.='<meta name="robots" content="noindex">';
    $html=str_replace('</head>',$head.'</head>',$html);
    $nav='<header class="header"><nav class="container" style="display:flex;flex-wrap:wrap;gap:24px;padding:24px"><a href="/">Адмирал</a><a href="/services/">Услуги</a><a href="/about/">О нас</a><a href="/contacts/">Контакты</a><a href="/news/">Новости</a></nav></header>';
    $footer='<footer class="footer container"><p>'.h(siteCatalog()['business']['name']).' · ИНН '.h(siteCatalog()['business']['inn']).'</p><a href="/privacy/">Политика обработки данных</a> · <a href="/terms/">Пользовательское соглашение</a> · <a href="/cookies/">Cookies</a><p><a href="tel:+74958856580">+7 (495) 885-65-80</a></p></footer>';
    echo str_replace('<div id="root"></div>','<div id="root">'.$nav.'<main id="main">'.$body.'</main>'.$footer.'</div>',$html);exit;
}
