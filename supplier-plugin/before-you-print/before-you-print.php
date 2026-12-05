<?php
/*
Plugin Name: Before You Print Supplier Catalogue
Description: Publish a versioned cylindrical bottle catalogue and a read-only browser agent from WordPress.
Version: 1.0.0
Requires PHP: 8.1
License: GPL-2.0-or-later
*/
defined('ABSPATH') || exit;
function byp_records() {
    $stored = get_option('byp_bottle_catalogue');
    if (is_array($stored)) { return $stored; }
    return json_decode(file_get_contents(__DIR__ . '/site/catalogue.json'), true);
}
add_action('admin_menu', function () {
    add_options_page('Bottle catalogue','Bottle catalogue','manage_options','byp-catalogue','byp_admin_page');
});
function byp_admin_page() {
    if (!current_user_can('manage_options')) { return; }
    $c = byp_records();
    if (isset($_POST['byp_update'])) {
        check_admin_referer('byp_save_catalogue');
        $body = json_decode(wp_unslash($_POST['records'] ?? ''),true);
        $valid = is_array($body) && array_is_list($body) && count($body)>0 && count($body)<=200;
        $ids = array();
        foreach ($valid ? $body : array() as $i) {
            if (!is_array($i) || !isset($i['id'],$i['name'],$i['shape'],$i['diameter'],$i['gap']) || !array_key_exists('wall',$i)
                || !is_string($i['id']) || !preg_match('/^[a-z0-9-]{1,60}$/D',$i['id']) || isset($ids[$i['id']])
                || !is_string($i['name']) || trim($i['name'])==='' || strlen($i['name'])>160 || !in_array($i['shape'],array('cylinder','tapered'),true)) { $valid=false;break; }
            foreach (array('diameter','wall','gap') as $k) {
                $v=$i[$k]; if ($k==='wall' && $v===null) { continue; }
                if ((!is_int($v) && !is_float($v)) || !is_finite((float)$v) || $v>1000 || ($k==='gap' ? $v<0 || $v>100 : $v<=0)) { $valid=false; break 2; }
            }
            $ids[$i['id']]=true;
        }
        if ($valid) {
            $items=array_map(function($i){return array_intersect_key($i,array_flip(array('id','name','shape','diameter','wall','gap')));},$body);
            $c=array('publisher'=>get_bloginfo('name'),'kind'=>'bottle','revision'=>'WP-'.substr(hash('sha256',wp_json_encode($items)),0,10),'unit'=>'mm','demo'=>false,'items'=>$items);
            update_option('byp_bottle_catalogue',$c,false); echo '<div class="notice notice-success"><p>Catalogue published.</p></div>';
        } else { echo '<div class="notice notice-error"><p>Invalid bottle records. The published catalogue was preserved.</p></div>'; }
    }
    echo '<div class="wrap"><h1>Bottle catalogue</h1><p>Publish the diameter, usable straight-wall height and seam gap in millimetres. Use null for an unverified wall height.</p>';
    echo '<p><a href="'.esc_url(home_url('/before-you-print/agent-manifest.json')).'">Agent manifest</a> · <a href="'.esc_url(home_url('/before-you-print/catalogue.json')).'">Public catalogue</a></p><form method="post">';
    wp_nonce_field('byp_save_catalogue');
    echo '<label for="byp-records">Bottle records (JSON)</label><br><textarea class="large-text code" id="byp-records" name="records" rows="18">'.esc_textarea(wp_json_encode($c['items'],JSON_PRETTY_PRINT)).'</textarea>';
    submit_button('Publish catalogue','primary','byp_update');echo '</form></div>';
}
add_action('parse_request',function($wp){
    $path=trim($wp->request,'/');$prefix='before-you-print';
    if($path!==$prefix && strpos($path,$prefix.'/')!==0){return;}
    if($path===$prefix && substr(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH),-1)!=='/'){wp_safe_redirect(home_url('/before-you-print/'));exit;}
    $file=ltrim(substr($path,strlen($prefix)),'/');if($file===''){$file='index.html';}
    $base=realpath(__DIR__.'/site');$target=realpath($base.'/'.$file);
    $types=array('html'=>'text/html','css'=>'text/css','js'=>'text/javascript','mjs'=>'text/javascript','json'=>'application/json','svg'=>'image/svg+xml','hocon'=>'text/plain');
    $ext=strtolower(pathinfo($file,PATHINFO_EXTENSION));
    if(!$target || strpos($target,$base.DIRECTORY_SEPARATOR)!==0 || !is_file($target) || !isset($types[$ext])){status_header(404);exit;}
    status_header(200);header('Content-Type: '.$types[$ext].'; charset=utf-8');header('Access-Control-Allow-Origin: *');header('X-Content-Type-Options: nosniff');
    if($file==='catalogue.json'){nocache_headers();echo wp_json_encode(byp_records());}else{readfile($target);}exit;
});

