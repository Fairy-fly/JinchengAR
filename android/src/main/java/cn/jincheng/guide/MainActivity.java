package cn.jincheng.guide;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.location.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.webkit.*;
import android.widget.FrameLayout;
import org.json.JSONObject;
import java.io.*;
import java.net.URLConnection;
import java.util.*;
import static android.Manifest.permission.*;

public final class MainActivity extends Activity implements LocationListener {
    private static final String SITE="https://appassets.androidplatform.net";
    private WebView web;
    private LocationManager lm;
    private Compass compass;
    private boolean locating,active,subscribed;
    private PermissionRequest capture;
    private Intent guide;
    private int asking,character;
    private boolean walkGuide;
    private final Haptics haptics=new Haptics();
    private String landmark="";
    private String flight;
    private boolean reduced,vibrate=true;
    private String pendingJson;
    private ValueCallback<Uri[]> fileCallback;
    private float declination;
    private Speech speech;
    private PowerWatch power;
    private Location fix;
    private boolean arActive,webPaused;
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final Runnable noFix=()->{
        if(locating&&active&&subscribed&&fix==null)
            send("weakLocation","message","暂未收到新位置，请到开阔处重试或查看地标");
    };
    private static boolean localPage(Uri u){
        return u.toString().startsWith(SITE+"/")&&Arrays.asList("/index.html","/field/","/field/index.html").contains(u.getPath());
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        lm=getSystemService(LocationManager.class);
        compass=new Compass(this,h->{
            if(h==null)send("headingLost");
            else send("heading","heading",h.heading,"cameraFacing",h.cameraFacing);
        });
        power=new PowerWatch(this,low->send("power","low",low));
        speech=new Speech(this,()->error("speech","缺少可用的离线中文语音，请看文字提示"));
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xfffff8ee);
        root.setOnApplyWindowInsetsListener((v,i)->{
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        web=new WebView(this);
        root.addView(web);
        setContentView(root);
        getWindow().setStatusBarColor(0xfffff8ee);
        getWindow().setNavigationBarColor(0xfffff8ee);
        getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        WebSettings prefs=web.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowFileAccess(false);
        prefs.setAllowContentAccess(false);
        prefs.setGeolocationEnabled(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
                if(!r.isForMainFrame()||!localPage(r.getUrl()))return true;
                if("/field/".equals(r.getUrl().getPath())){
                    v.loadUrl(SITE+"/field/index.html");return true;
                }
                return false;
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
                locating=false;guide=null;flight=null;fix=null;unsubscribe();speech.stop();
            }
            @Override public void onPageFinished(WebView v,String url){
                send("power","low",power.low);
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri uri=r.getUrl();
                String path=uri.getPath();
                if(uri.toString().startsWith(SITE+"/") && path!=null && !path.contains("..") && !path.contains("\\")){
                    String type=URLConnection.guessContentTypeFromName(path);
                    switch(path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT)){
                        case "js": case "mjs":type="text/javascript";break;
                        case "json":type="application/json";break;
                        case "svg":type="image/svg+xml";break;
                        case "css":type="text/css";break;
                        case "webp":type="image/webp";break;
                        case "wasm":type="application/wasm";break;
                    }
                    try{
                        Map<String,String> headers=new HashMap<>();
                        headers.put("Content-Security-Policy","default-src 'self' blob: data:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
                        return new WebResourceResponse(type==null?"application/octet-stream":type,"UTF-8",200,"OK",headers,getAssets().open(path.substring(1)));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Missing",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(fileCallback!=null)return false;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String accepted=Arrays.toString(params.getAcceptTypes());
                pick.setType(accepted.contains("image/")?"image/*":"*/*");
                pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try{startActivityForResult(pick,4);fileCallback=callback;return true;}
                catch(android.content.ActivityNotFoundException e){return false;}
            }
            @Override public void onPermissionRequest(PermissionRequest r){
                if(!SITE.equals(r.getOrigin().toString().replaceFirst("/$","")) || capture!=null ||
                   !Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){
                    r.deny(); return;
                }
                capture=r;
                resolveRequests();
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){ if(capture==r)capture=null; }
        });
        web.addJavascriptInterface(new Bridge(),"Jincheng");
        web.loadUrl(SITE+"/index.html");
        if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::handleBack);
    }
    @Override public void onBackPressed(){handleBack();}
    private void handleBack(){
        web.evaluateJavascript("!!(window.onJinchengBack && window.onJinchengBack())", result->{
            if(!"true".equals(result)&&!isFinishing()){
                if(web.getUrl()!=null&&web.getUrl().startsWith(SITE+"/field/"))web.loadUrl(SITE+"/index.html");
                else moveTaskToBack(true);
            }
        });
    }
    public final class Bridge {
        @JavascriptInterface public boolean lowPower(){return power.low;}
        @JavascriptInterface public void speak(String message){runOnUiThread(()->{if(active)speech.speak(message);});}
        @JavascriptInterface public void stopSpeech(){runOnUiThread(speech::stop);}
        @JavascriptInterface public void saveJson(String json){
            runOnUiThread(()->{
                if(pendingJson!=null||json==null){error("save","无法保存，请稍后重试");return;}
                pendingJson=json;
                Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("application/json").putExtra(Intent.EXTRA_TITLE,"锦城引路-"+System.currentTimeMillis()+".json");
                try{startActivityForResult(save,5);}
                catch(android.content.ActivityNotFoundException e){pendingJson=null;error("save","系统文件选择器不可用");}
            });
        }
        @JavascriptInterface public boolean locationGranted(){return has(ACCESS_FINE_LOCATION);}
        @JavascriptInterface public void startLocation(){runOnUiThread(()->{locating=true;resolveRequests();});}
        @JavascriptInterface public void stopLocation(){runOnUiThread(()->{locating=false;fix=null;guide=null;unsubscribe();});}
        @JavascriptInterface public void settings(){runOnUiThread(()->{
            try{startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}
            catch(RuntimeException ex){error("settings","请在系统设置中手动管理权限");}
        });}
        @JavascriptInterface public void selectCharacter(int index){
            if(index>=0&&index<=5)runOnUiThread(()->character=index);
        }
        @JavascriptInterface public void haptic(String event){
            runOnUiThread(()->{if(active)haptics.cue(web,event);});
        }
        @JavascriptInterface public void prepareGuide(String cue,boolean still,boolean feedback){
            runOnUiThread(()->{
                String text=cue==null?"":cue.trim().replaceAll("[\\p{Cntrl}]"," ");
                landmark=text.substring(0,Math.min(48,text.length()));
                reduced=still;vibrate=feedback;
            });
        }
        @JavascriptInterface public void setTravelMode(String mode){
            if("walk".equals(mode)||"fly".equals(mode))runOnUiThread(()->walkGuide="walk".equals(mode));
        }
        @JavascriptInterface public void prepareFlight(String json){
            runOnUiThread(()->flight=json!=null&&json.length()<=145000?json:null);
        }
        @JavascriptInterface public void openAR(double bearing,double distance,String label){

            runOnUiThread(()->{
                String cue=landmark;
                landmark="";
                String route=flight;
                flight=null;
                if(!active||guide!=null||arActive||capture!=null||asking!=0||!Double.isFinite(bearing)||
                   !Double.isFinite(distance)||!canGuide(distance)){
                    error("ar","请先在室外停步，等待精确定位并确认下一点距离足够");return;
                }
                guide=new Intent(MainActivity.this,GuideActivity.class).putExtra("bearing",(float)Direction.wrap(bearing))
                    .putExtra("landmark",cue).putExtra("flight",route).putExtra("reduced",reduced).putExtra("haptics",vibrate)
                    .putExtra("distance",(float)distance).putExtra("character",character).putExtra("walk",walkGuide).putExtra("label",label).putExtra("declination",declination);
                resolveRequests();
            });
        }
    }
    private boolean has(String p){return checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    private boolean canGuide(double distance){
        return locating&&has(ACCESS_FINE_LOCATION)&&fix!=null&&
            Direction.usableFix((SystemClock.elapsedRealtimeNanos()-fix.getElapsedRealtimeNanos())/1000000,fix.getAccuracy(),distance);
    }
    private void requestAccess(int type,String... permissions){
        asking=type;
        try{requestPermissions(permissions,type);}
        catch(RuntimeException e){deny(type);}
    }
    private void deny(int code){
        asking=0;
        if(code==1){
            if(capture!=null){capture.deny();capture=null;}
            guide=null;
            error("camera","未授权相机，可在应用设置中开启");
        }else{
            locating=false;fix=null;unsubscribe();
            error("location","未授权定位，可手动选择起点");
        }
    }
    private void resolveRequests(){
        if(!active||asking!=0||arActive||isFinishing()||isDestroyed())return;
        if(capture!=null||guide!=null){
            if(!has(CAMERA)){requestAccess(1,CAMERA);return;}
            if(capture!=null){capture.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});capture=null;}
            if(guide!=null){
                Intent next=guide;
                guide=null;
                if(!canGuide(next.getFloatExtra("distance",0))){
                    error("ar","位置已过期，请等待新定位再核对方向");
                }else{
                    try{startActivityForResult(next,3);arActive=true;return;}
                    catch(RuntimeException ex){error("ar","无法进入方向核对，请按地标行走");}
                }
            }
        }
        if(locating&&!subscribed){
            if(!has(ACCESS_COARSE_LOCATION)&&!has(ACCESS_FINE_LOCATION)){
                requestAccess(2,ACCESS_FINE_LOCATION,ACCESS_COARSE_LOCATION);return;
            }
            for(String provider:new String[]{"gps","network","fused"}){
                try{
                    if(lm.isProviderEnabled(provider)){
                        lm.requestLocationUpdates(provider,1000,0,this);
                        subscribed=true;
                    }
                }catch(IllegalArgumentException|SecurityException ignored){}
            }
            if(!subscribed){locating=false;error("location","请开启系统定位，或手动选择起点");}
            else handler.postDelayed(noFix,18000);
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        if(code!=asking)return;
        asking=0;
        if((code==1&&!has(CAMERA))||
           (code==2&&!has(ACCESS_COARSE_LOCATION)&&!has(ACCESS_FINE_LOCATION)))deny(code);
        resolveRequests();
    }
    @Override public void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==4&&fileCallback!=null){
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
            fileCallback=null;
        }
        if(req==5){
            String json=pendingJson;
            pendingJson=null;
            if(result!=RESULT_OK||data==null||data.getData()==null||json==null){error("save","已取消或导出内容失效");return;}
            new Thread(()->{
                try(OutputStream stream=getContentResolver().openOutputStream(data.getData(),"wt")){
                    if(stream==null)throw new IOException();
                    stream.write(json.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                }catch(Exception e){runOnUiThread(()->error("save","文件写入失败"));return;}
                runOnUiThread(()->send("saved"));
            }).start();
        }
        if(req==3){
            arActive=false;fix=null;
            int index=data==null?-1:data.getIntExtra("index",-1);
            if(index>=0&&index<=5&&index!=character){
                character=index;
                send("arCharacter","index",index);
            }
            if(result==RESULT_OK&&data!=null&&data.getBooleanExtra("legEnd",false)){
                send("arLegEnd","turn",data.getIntExtra("turn",0),"message",data.getStringExtra("message"),"index",character);
            }else if(data!=null&&data.hasExtra("error"))error("ar",data.getStringExtra("error"));
            else send("arClosed","confirmed",result==RESULT_OK&&data!=null&&data.getBooleanExtra("confirmed",false));
        }
    }
    @Override public void onLocationChanged(Location loc){
        long age=(SystemClock.elapsedRealtimeNanos()-loc.getElapsedRealtimeNanos())/1000000;
        if(!locating||!subscribed||!active||age<0||age>10000||!loc.hasAccuracy()||loc.getAccuracy()<=0||
           !Float.isFinite(loc.getAccuracy())||!Double.isFinite(loc.getLatitude())||!Double.isFinite(loc.getLongitude()))return;
        if(fix!=null){
            long elapsed=(loc.getElapsedRealtimeNanos()-fix.getElapsedRealtimeNanos())/1000000;
            if(elapsed<0||(elapsed<700&&loc.getAccuracy()>=fix.getAccuracy()))return;
        }
        fix=new Location(loc);
        handler.removeCallbacks(noFix);
        declination=new GeomagneticField((float)loc.getLatitude(),(float)loc.getLongitude(),(float)loc.getAltitude(),loc.getTime()).getDeclination();
        compass.declination=declination;
        compass.start();
        Float speed=loc.hasSpeed()&&Float.isFinite(loc.getSpeed())&&
            (!loc.hasSpeedAccuracy()||loc.getSpeedAccuracyMetersPerSecond()<=.65f)?loc.getSpeed():null;
        send("location","speed",speed,"lat",loc.getLatitude(),"lng",loc.getLongitude(),"accuracy",loc.getAccuracy(),"time",System.currentTimeMillis()-age,"precise",has(ACCESS_FINE_LOCATION));
    }
    @Override public void onProviderDisabled(String p){if(locating&&active&&subscribed){fix=null;unsubscribe();resolveRequests();}}
    @Override public void onProviderEnabled(String p){if(locating&&active&&subscribed){fix=null;unsubscribe();resolveRequests();}}
    @Override public void onStatusChanged(String p,int s,Bundle b){}
    private void error(String source,String message){send("error","source",source,"message",message);}
    private void send(String type,Object... args){
        if(isDestroyed()||isFinishing())return;
        try{
            JSONObject obj=new JSONObject().put("type",type);
            for(int i=0;i<args.length;i+=2)obj.put((String)args[i],args[i+1]);
            web.evaluateJavascript("window.onJincheng && window.onJincheng("+obj+")",null);
        }catch(org.json.JSONException ignored){}
    }
    private void unsubscribe(){
        if(subscribed)try{lm.removeUpdates(this);}catch(SecurityException ignored){}
        subscribed=false;
        compass.stop();
        handler.removeCallbacks(noFix);
    }
    @Override public void onResume(){
        super.onResume();
        active=true;
        if(webPaused){webPaused=false;web.onResume();}
        power.start();resolveRequests();
    }
    @Override public void onPause(){
        active=false;unsubscribe();power.stop();speech.stop();
        // A runtime permission dialog pauses this Activity while the page stays visible.
        // Sending visibilitychange here would cancel the capture or location that requested it.
        if(asking==0){web.onPause();webPaused=true;}
        if(guide==null)fix=null;
        super.onPause();
    }
    @Override public void onStop(){
        if(!webPaused){web.onPause();webPaused=true;}
        super.onStop();
    }
    @Override public void onDestroy(){
        if(capture!=null)capture.deny();
        if(fileCallback!=null)fileCallback.onReceiveValue(null);
        speech.close();
        web.removeJavascriptInterface("Jincheng");
        web.destroy();
        super.onDestroy();
    }
}



