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
    private String pendingJson;
    private ValueCallback<Uri[]> fileCallback;
    private float declination;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        lm=getSystemService(LocationManager.class);
        compass=new Compass(this, h -> send("heading","heading",h));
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
                return !r.getUrl().toString().startsWith(SITE+"/index.html");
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
            if(!"true".equals(result)&&!isFinishing())moveTaskToBack(true);
        });
    }
    public final class Bridge {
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
        @JavascriptInterface public void startLocation(){runOnUiThread(()->{locating=true;resolveRequests();});}
        @JavascriptInterface public void stopLocation(){runOnUiThread(()->{locating=false;unsubscribe();});}
        @JavascriptInterface public void settings(){runOnUiThread(()->startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName()))));}
        @JavascriptInterface public void selectCharacter(int index){
            if(index>=0&&index<=5)runOnUiThread(()->character=index);
        }
        @JavascriptInterface public void openAR(double bearing,double distance,String label){
            if(!Double.isFinite(bearing)||!Double.isFinite(distance)||distance<0)return;
            runOnUiThread(()->{
                guide=new Intent(MainActivity.this,GuideActivity.class).putExtra("bearing",(float)(bearing%360))
                    .putExtra("distance",(float)distance).putExtra("character",character).putExtra("label",label).putExtra("declination",declination);
                resolveRequests();
            });
        }
    }
    private boolean has(String p){return checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    private void resolveRequests(){
        if(!active||asking!=0)return;
        if(capture!=null||guide!=null){
            if(!has(CAMERA)){requestPermissions(new String[]{CAMERA},asking=1);return;}
            if(capture!=null){capture.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});capture=null;}
            if(guide!=null){startActivityForResult(guide,3);guide=null;return;}
        }
        if(locating&&!subscribed){
            if(!has(ACCESS_COARSE_LOCATION)&&!has(ACCESS_FINE_LOCATION)){
                requestPermissions(new String[]{ACCESS_FINE_LOCATION,ACCESS_COARSE_LOCATION},asking=2);return;
            }
            for(String provider:new String[]{"gps","network","fused"}){
                try{
                    if(lm.isProviderEnabled(provider)){
                        lm.requestLocationUpdates(provider,1000,0,this);
                        subscribed=true;
                    }
                }catch(IllegalArgumentException|SecurityException ignored){}
            }
            if(!subscribed)error("location","请开启系统定位，或手动选择起点");
        }
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        asking=0;
        if(code==1&&!has(CAMERA)){
            if(capture!=null){capture.deny();capture=null;}
            guide=null;
            error("camera","未授权相机，可在应用设置中开启");
        }
        if(code==2&&!has(ACCESS_COARSE_LOCATION)&&!has(ACCESS_FINE_LOCATION)){
            locating=false;
            error("location","未授权定位，可手动选择起点");
        }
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
            if(data!=null&&data.hasExtra("error"))error("ar",data.getStringExtra("error"));
            else send("arClosed");
        }
    }
    @Override public void onLocationChanged(Location loc){
        long age=(SystemClock.elapsedRealtimeNanos()-loc.getElapsedRealtimeNanos())/1000000;
        if(!locating||!active||age>15000||!loc.hasAccuracy())return;
        declination=new GeomagneticField((float)loc.getLatitude(),(float)loc.getLongitude(),(float)loc.getAltitude(),loc.getTime()).getDeclination();
        compass.declination=declination;
        send("location","lat",loc.getLatitude(),"lng",loc.getLongitude(),"accuracy",loc.getAccuracy(),"time",loc.getTime(),"precise",has(ACCESS_FINE_LOCATION));
    }
    @Override public void onProviderDisabled(String p){if(locating){unsubscribe();resolveRequests();}}
    @Override public void onProviderEnabled(String p){if(locating){unsubscribe();resolveRequests();}}
    @Override public void onStatusChanged(String p,int s,Bundle b){}
    private void error(String source,String message){send("error","source",source,"message",message);}
    private void send(String type,Object... args){
        try{
            JSONObject obj=new JSONObject().put("type",type);
            for(int i=0;i<args.length;i+=2)obj.put((String)args[i],args[i+1]);
            web.evaluateJavascript("window.onJincheng && window.onJincheng("+obj+")",null);
        }catch(org.json.JSONException ignored){}
    }
    private void unsubscribe(){lm.removeUpdates(this);subscribed=false;}
    @Override public void onResume(){super.onResume();active=true;web.onResume();compass.start();resolveRequests();}
    @Override public void onPause(){active=false;unsubscribe();compass.stop();web.onPause();super.onPause();}
    @Override public void onDestroy(){web.destroy();super.onDestroy();}
}




