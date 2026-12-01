<?php
/**
 * Plugin Name: Sasta Milaga Travel Comparison (Ktemia)
 * Description: Read-only supplier search, pagination and booking-link discovery. No orders or payment changes.
 */
if ( ! defined('ABSPATH') ) exit;

function smkt_key() {
    return defined('SM_KTEMIA_API_KEY') ? (string) SM_KTEMIA_API_KEY : (string) getenv('KTEMIA_API_KEY');
}
function smkt_enabled() {
    return defined('SM_KTEMIA_PUBLIC_SEARCH') && SM_KTEMIA_PUBLIC_SEARCH === true
        && smkt_key() !== '' && function_exists('smfb_limited');
}
function smkt_response($data, $status=200) {
    $r=new WP_REST_Response($data,$status);
    $r->header('Cache-Control','private, no-store, max-age=0');
    return $r;
}
function smkt_error($message,$status=400) {
    return smkt_response(array('message'=>$message),$status);
}
function smkt_allowed($scope,$limit) {
    if (!smkt_enabled()) return smkt_error('Ktemia comparison is not enabled.',503);
    if (smfb_limited('ktemia_'.$scope,$limit,600)) return smkt_error('Search limit reached. Try again later.',429);
    // A site-wide soft cap complements the existing visitor limit. Provider quota
    // and upstream WAF rate limiting must also be configured before public enablement.
    $key='smkt_day_'.gmdate('Ymd');
    $cap=defined('SM_KTEMIA_DAILY_LIMIT') ? max(1,(int)SM_KTEMIA_DAILY_LIMIT) : 50;
    $n=(int)get_transient($key);
    if ($n >= $cap) return smkt_error('Daily comparison limit reached. Use partner links.',429);
    set_transient($key,$n+1,DAY_IN_SECONDS);
    return null;
}
function smkt_date($d) {
    return is_string($d) && preg_match('/^\d{4}-\d{2}-\d{2}$/D',$d) &&
        checkdate((int)substr($d,5,2),(int)substr($d,8,2),(int)substr($d,0,4)) &&
        $d >= gmdate('Y-m-d') && $d <= gmdate('Y-m-d',time()+366*DAY_IN_SECONDS);
}
function smkt_call($method,$path,$query=array(),$body=null) {
    $url='https://api.ktemia.com/'.$path;
    if ($query) $url=add_query_arg($query,$url);
    $args=array('method'=>$method,'timeout'=>40,'redirection'=>0,'limit_response_size'=>4000000,
        'headers'=>array('X-API-Key'=>smkt_key(),'Accept'=>'application/json','Content-Type'=>'application/json'));
    if ($body!==null) $args['body']=wp_json_encode($body);
    $r=wp_remote_request($url,$args);
    if (is_wp_error($r)) return smkt_error('Supplier connection unavailable.',502);
    $status=wp_remote_retrieve_response_code($r);
    if ($status===404) return smkt_error('No matching supplier results or search expired.',404);
    if ($status===429) return smkt_error('Supplier search limit reached.',429);
    if ($status<200 || $status>=300) return smkt_error('Supplier could not complete this request.',502);
    $d=json_decode(wp_remote_retrieve_body($r),true);
    if (!is_array($d)) return smkt_error('Invalid supplier response.',502);
    return $d;
}
function smkt_text($s) { return is_scalar($s)?mb_substr(sanitize_text_field((string)$s),0,200):''; }
function smkt_price($amount,$currency) {
    if (!is_numeric($amount)||!is_string($currency)||!preg_match('/^[A-Z]{3}$/D',$currency)||!is_finite((float)$amount)||(float)$amount<0) return null;
    return array('amount'=>(float)$amount,'currency'=>$currency);
}
function smkt_link($url) {
    if (!is_string($url)||strlen($url)>12000) return null;
    $p=wp_parse_url($url);
    return is_array($p)&&($p['scheme']??'')==='https'&&!empty($p['host'])&&!isset($p['user'])&&!isset($p['pass']) ? $url : null;
}
function smkt_options($type,$row,$details=false) {
    $raw=$row['bookingOptions']??array();
    if ($type==='hotels' && !$raw && isset($row['bestOption'])) $raw=array($row['bestOption']);
    if (!is_array($raw)) return array();
    $out=array();
    foreach(array_slice($raw,0,100) as $o) {
        if(!is_array($o)) continue;
        $provider=$type==='flights'?($o['providerCode']??''):($o['provider']??'');
        if(is_array($provider)) $provider=$provider['name']??$provider['code']??'';
        if ($type==='flights') {
            $total=smkt_price($o['totalPrice']??null,$o['currency']??null);
            $price=smkt_price($o['price']??null,$o['currency']??null);
            $basis=$total?'Whole party':'Per person';
        } else {
            $t=$o['totalPrice']??array(); $p=$o['price']??array();
            $total=is_array($t)?smkt_price($t['amount']??null,$t['currency']??null):null;
            $price=is_array($p)?smkt_price($p['amount']??null,$p['currency']??null):null;
            $basis=$type==='hotels'?($total?'Entire stay, taxes included':'Stay before taxes'):($total?'Rental total; check fees':'Supplier displayed rate');
        }
        if(!$total&&!$price) continue;
        $out[]=array('provider'=>smkt_text($provider),'price'=>$total?:$price,'basis'=>$basis,
            'taxEstimated'=>!empty($o['taxEstimated']),'memberRate'=>!empty($o['privateDeal']),
            'url'=>$details?smkt_link($o['providerUrl']??null):null);
    }
    return $out;
}
function smkt_item($type,$row,$details=false) {
    if(!is_array($row)) return null;
    $id=$row['id']??'';
    if(!is_string($id)||$id===''||strlen($id)>200) return null;
    $title='';$meta=array();
    if($type==='flights') {
        foreach(array_slice($row['legs']??array(),0,6) as $leg) {
            $seg=$leg['segments']??array();
            if(!$seg||!is_array($seg)) continue;
            $a=reset($seg);$z=end($seg);
            $route=smkt_text($a['origin']??'').' → '.smkt_text($z['destination']??'');
            if(!$title)$title=$route;
            $meta[]=$route.' · '.smkt_text($leg['departure']??'').' – '.smkt_text($leg['arrival']??'').' · '.smkt_text($leg['stops']??'?').' stops · '.smkt_text($leg['duration']??'?').' min';
            $meta[]=implode(' / ',array_map(function($s){return smkt_text(($s['airline']??'').' '.($s['flightNumber']??''));},array_slice($seg,0,10)));
        }
    } elseif($type==='hotels') {
        $title=smkt_text($row['name']??'Accommodation');
        $meta[]=smkt_text($row['location']['city']??'');
    } else {
        $title=smkt_text($row['car']['name']??'Rental car');
        $meta[]=smkt_text($row['agency']['name']??'').' · '.smkt_text($row['car']['class']??'').' · '.smkt_text($row['car']['transmission']??'');
    }
    return array('id'=>$id,'title'=>$title?:'Supplier result','meta'=>$meta,'options'=>smkt_options($type,$row,$details));
}
function smkt_rest(WP_REST_Request $req) {
    $type=$req['type'];$op=$req['op'];
    $limit=($op==='search')?3:12;
    if($denied=smkt_allowed($op,$limit))return $denied;
    $in=$req->get_json_params();if(!is_array($in))$in=array();
    if($op==='locations') {
        if($type==='flights')return smkt_error('Enter airport codes instead.');
        $q=trim((string)($in['query']??''));
        if(mb_strlen($q)<2||mb_strlen($q)>80)return smkt_error('Enter a city or airport name.');
        $d=smkt_call('GET',$type.'/locations',array('query'=>$q));
        if($d instanceof WP_REST_Response)return $d;
        $out=array();
        foreach(array_slice($d['locations']??array(),0,20) as $v) {
            if(($v['locationType']??'')==='hotel')continue;
            $id=smkt_text($v['locationId']??'');$name=smkt_text($v['name']??'');
            if($id!==''&&$name!=='')$out[]=array('id'=>$id,'name'=>$name,'type'=>smkt_text($v['locationType']??''));
        }
        return smkt_response(array('locations'=>$out));
    }
    if($op==='search') {
        $dep=$in['departure']??'';$ret=$in['return']??'';
        if(!smkt_date($dep)||($ret!==''&&(!smkt_date($ret)||$ret<$dep))||($type!=='flights'&&($ret===''||$ret<=$dep)))return smkt_error('Choose valid future travel dates.');
        $adults=filter_var($in['adults']??1,FILTER_VALIDATE_INT);
        if($adults===false||$adults<1||$adults>9)return smkt_error('Choose 1–9 adults.');
        $body=array();
        if($type==='flights') {
            $from=strtoupper((string)($in['origin']??''));$to=strtoupper((string)($in['destination']??''));
            if(!preg_match('/^[A-Z]{3,4}$/D',$from)||!preg_match('/^[A-Z]{3,4}$/D',$to)||$from===$to)return smkt_error('Enter distinct airport codes.');
            $cabin=$in['cabin']??'economy';if($cabin==='premium')$cabin='premiumEconomy';
            if(!in_array($cabin,array('economy','premiumEconomy','business','first'),true))return smkt_error('Invalid cabin.');
            $body=array('origin'=>$from,'destination'=>$to,'departureDate'=>$dep,'cabin'=>$cabin,'passengers'=>array('adults'=>$adults),'sortBy'=>'price');
            if($ret!=='')$body['returnDate']=$ret;
            // Child/infant fares are not silently mapped to adult fares.
            if(!empty($in['ages']))return smkt_error('Child and infant comparison requires a separate quote.');
            $cur=$in['currency']??'USD';
            if(in_array($cur,array('USD','EUR','GBP','SAR','AED'),true))$body['currency']=$cur;
        } else {
            $loc=(string)($in['location']??'');
            if(!preg_match('/^[A-Za-z0-9_-]{1,100}$/D',$loc))return smkt_error('Choose a location from supplier lookup.');
            if($type==='hotels') {
                $rooms=filter_var($in['rooms']??1,FILTER_VALIDATE_INT);
                if($rooms===false||$rooms<1||$rooms>$adults)return smkt_error('Choose valid room occupancy.');
                if(!empty($in['ages']))return smkt_error('Child occupancy requires a separate quote.');
                $body=array('location'=>$loc,'checkin'=>$dep,'checkout'=>$ret,'adults'=>$adults,'rooms'=>$rooms);
            } else {
                $age=filter_var($in['driverAge']??null,FILTER_VALIDATE_INT);
                if($age===false||$age<18||$age>99)return smkt_error('Enter driver age.');
                $body=array('pickupLocation'=>$loc,'pickupDate'=>$dep,'dropoffDate'=>$ret,'driverAge'=>$age,'pickupTime'=>'12:00','dropoffTime'=>'12:00','priceMode'=>'total');
            }
        }
        $d=smkt_call('POST',$type.'/search',array(),$body);
        if($d instanceof WP_REST_Response)return $d;
        $token=$d['searchToken']??'';
        if(!is_string($token)||$token==='')return smkt_error('Supplier did not return a search reference.',502);
        return smkt_response(array('token'=>$token));
    }
    $token=$in['token']??'';
    if(!is_string($token)||strlen($token)>3000||!preg_match('/^[A-Za-z0-9_.=-]+$/D',$token))return smkt_error('Invalid search reference.');
    $query=array('token'=>$token);
    if($op==='details'){
        $id=$in['id']??'';
        if(!is_string($id)||!preg_match('/^[A-Za-z0-9_-]{1,200}$/D',$id))return smkt_error('Invalid result reference.');
        $query['resultId']=$id;
    }
    $d=smkt_call('GET',$type.'/'.($op==='page'?'results':'details'),$query);
    if($d instanceof WP_REST_Response)return $d;
    if($op==='details') {
        $row=$d[$type==='flights'?'flight':($type==='hotels'?'hotel':'car')]??$d;
        $row['id']=$row['id']??$id;
        return smkt_response(array('item'=>smkt_item($type,$row,true)));
    }
    $out=array();foreach(array_slice($d[$type]??array(),0,30) as $row)if($v=smkt_item($type,$row))$out[]=$v;
    return smkt_response(array('items'=>$out,'nextToken'=>is_string($d['nextToken']??null)?$d['nextToken']:null,'totalResults'=>is_numeric($d['totalResults']??null)?(int)$d['totalResults']:null));
}
add_action('rest_api_init',function(){
    register_rest_route('sm-travel/v1','/ktemia/config',array('methods'=>'GET','permission_callback'=>'__return_true','callback'=>function(){return smkt_response(array('enabled'=>smkt_enabled()));}));
    register_rest_route('sm-travel/v1','/ktemia/(?P<type>flights|hotels|cars)/(?P<op>locations|search|page|details)',array('methods'=>'POST','permission_callback'=>'__return_true','callback'=>'smkt_rest'));
});
