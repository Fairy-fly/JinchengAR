package cn.jincheng.guide;

import android.app.Activity;
import android.content.Intent;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import org.json.JSONObject;
import org.json.JSONArray;
import android.graphics.*;
import android.opengl.GLSurfaceView;
import android.opengl.Matrix;
import android.os.*;
import android.view.*;
import android.widget.*;
import com.google.ar.core.*;
import com.google.ar.core.Camera;
import java.nio.*;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;
import static android.opengl.GLES20.*;
import static android.opengl.GLES11Ext.GL_TEXTURE_EXTERNAL_OES;

/** Live guidance on one GPS leg. Standalone checks use a stationary ground anchor. */
public final class GuideActivity extends Activity implements GLSurfaceView.Renderer, LocationListener {
    private LocationManager locations;
    private Direction.Leg leg;
    private volatile long fixAt;
    private volatile int invitation;
    private double[][] lakes;
    private int lastLake=-1;
    private long lastSample;
    private volatile float course;
    private boolean warned;
    private volatile boolean turnSoon;
    private int showingTurn,character;
    private static final String[] NAMES={"春知意","夏日花涧","秋叶漫舞","冬雪灵","时见","星眠"};
    private float lastLead;
    private long lastLeadTime;
    private long missingSince;
    private TextView routeTitle;
    private Plane ground;
    private final GroundTrace trace=new GroundTrace();
    private long rebaseAfter;
    private boolean showingWait;
    private boolean depthEnabled;
    private float ambient=1;
    private long lightTime;
    private void parseRoute(String json) throws Exception{
        JSONObject packet=new JSONObject(json);
        JSONArray points=packet.getJSONArray("points");
        int n=points.length();
        if(n<2||n>2500)throw new IllegalArgumentException();
        double[] lat=new double[n],lng=new double[n];
        for(int i=0;i<n;i++){
            JSONArray pair=points.getJSONArray(i);
            lat[i]=pair.getDouble(0);lng[i]=pair.getDouble(1);
        }
        leg=new Direction.Leg(lat,lng,packet.getDouble("progress"),packet.getDouble("end"),
                bearing,getIntent().getFloatExtra("distance",0));
        JSONArray rings=packet.optJSONArray("lakes");
        if(rings!=null&&rings.length()<=8){
            lakes=new double[rings.length()][];
            for(int i=0;i<lakes.length;i++){
                JSONArray ring=rings.optJSONArray(i);
                if(ring==null||ring.length()<3||ring.length()>128)continue;
                double[] outline=lakes[i]=new double[ring.length()*2];
                for(int j=0;j<ring.length();j++){
                    JSONArray point=ring.optJSONArray(j);
                    if(point==null){lakes[i]=null;break;}
                    outline[2*j]=point.optDouble(0);
                    outline[2*j+1]=point.optDouble(1);
                }
            }
        }
        locations=getSystemService(LocationManager.class);
    }
    private boolean subscribe(){
        if(checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION)!=android.content.pm.PackageManager.PERMISSION_GRANTED)return false;
        boolean ok=false;
        for(String provider:new String[]{"gps","fused","network"}){
            try{
                if(locations.isProviderEnabled(provider)){
                    locations.requestLocationUpdates(provider,750,0,this);
                    ok=true;
                }
            }catch(RuntimeException ignored){}
        }
        return ok;
    }
    @Override public void onProviderEnabled(String provider){}
    @Override public void onProviderDisabled(String provider){fixAt=0;}
    @Override public void onStatusChanged(String provider,int status,Bundle extras){}
    @Override public void onLocationChanged(Location l){
        if(!running||failed||leg==null)return;
        long t=l.getElapsedRealtimeNanos()/1000000,age=SystemClock.elapsedRealtime()-t;
        if(t<=lastSample||age<0||age>3000||!l.hasAccuracy()||l.getAccuracy()>10)return;
        lastSample=t;
        int state=leg.update(l.getLatitude(),l.getLongitude(),l.getAccuracy(),t);
        String ahead=leg.turn==2?"折返":leg.turn<0?"左转":leg.turn>0?"右转":"核对地标";
        if(state==Direction.Leg.END){
            if(!failed){
                failed=true;
                hideGuidance();
                setResult(RESULT_OK,selection().putExtra("legEnd",true).putExtra("turn",leg.turn)
                    .putExtra("message","即将"+ahead+"，请停稳查看地图和现场标志"));
                finish();
            }
            return;
        }
        if(state!=Direction.Leg.GOOD){
            lastLake=-1;
            fixAt=0;turnSoon=false;hideGuidance();
            routeTitle.setText("定位偏移 · 暂停方向提示");
            return;
        }
        course=(float)leg.bearing;
        int lake=-1;
        if(lakes!=null&&leg.turn==0&&leg.remaining>=42){
            for(int i=0;i<lakes.length;i++){
                if(lakes[i]!=null&&GuideMotion.lakeOnRight(lakes[i],l.getLatitude(),l.getLongitude(),
                        leg.bearing,l.getAccuracy())){lake=i;break;}
            }
        }
        invitation=lake>=0&&lastLake==lake&&fixAt!=0&&t-fixAt<=3000?GuideMotion.LAKE:
            GuideMotion.invitationFor(!landmark.isEmpty(),leg.turn,leg.remaining,l.getAccuracy());
        lastLake=lake;
        fixAt=t;
        turnSoon=leg.turn!=0&&leg.remaining<=(turnSoon?26:22);
        if(turnSoon&&!warned&&stopped){
            warned=true;
            if(vibrate)haptics.cue(layer,"turn");
        }
        routeTitle.setTextColor(turnSoon?0xffffdea0:0xffb4f4da);
        routeTitle.setText((turnSoon?"临近路口 · 约 ":walking?"步行带路 · 约 ":"空间领飞 · 约 ")+Math.round(leg.remaining)+" 米后"+ahead+
                (landmark.isEmpty()?"":" · "+landmark));
    }
    private boolean freshPosition(long now){
        return leg==null||(fixAt!=0&&now-fixAt<=3600);
    }
    private Session session;
    private Compass compass;
    private GLSurfaceView surface;
    private GuideLayer layer;
    private Button confirm;

    private final Haptics haptics=new Haptics();
    private final GuideMotion motion=new GuideMotion();
    private volatile boolean stopped;
    private volatile boolean reduced;
    private boolean preferStill,vibrate,walking;
    private PowerWatch power;
    private long animationStart,firstShown;
    private String landmark;
    private volatile long latestGuidance;
    private boolean ready;
    private TextView status;
    private float bearing;
    private Anchor anchor;
    private int width,height,texture,program,sampler,position,uv;
    private volatile boolean running;
    private final Direction.North north=new Direction.North();
    private final Handler handler=new Handler(Looper.getMainLooper());
    private volatile long freshFrame;
    private long lastFrameTimestamp,trackingSince;
    private int limit;
    private Pose origin;
    private final Runnable watchdog=new Runnable(){
        @Override public void run(){
            if(!running||failed)return;
            long now=SystemClock.elapsedRealtime();
            if(leg!=null&&stopped){
                if(!freshPosition(now)||!currentHeading(now)||now-latestGuidance>600){
                    if(missingSince==0)missingSince=now;
                    if(now-missingSince>11000){fail("追踪不稳，已暂停引路，请查看地图");return;}
                }else missingSince=0;
            }
            if(now-entered>limit){fail("方向核对已结束，请重新确认位置");return;}
            if(!stopped&&now-entered>10000){fail("请先停稳并重新确认位置");return;}
            if(now-freshFrame>500||!currentHeading(now)||!freshPosition(now)){
                if(firstShown>0)status.setText("正在重新核对位置和朝向");
                hideGuidance();
            }
            if(now-freshFrame>4000){fail("相机画面暂停，请回到路线重试");return;}
            handler.postDelayed(this,250);
        }
    };
    private volatile boolean failed;
    private long entered;
    private String previous="";
    private final FloatBuffer quad=buffer(-1,-1,1,-1,-1,1,1,1);
    private final FloatBuffer coords=buffer(0,0,0,0,0,0,0,0);
    private final float[] projection=new float[16],view=new float[16],vp=new float[16],point=new float[4];
    private static final float[] ARROW={0,.48f,.36f,.05f,.13f,.1f,.13f,-.42f,-.13f,-.42f,-.13f,.1f,-.36f,.05f};

    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private void applyPower(boolean low){
        reduced=low||preferStill||!android.animation.ValueAnimator.areAnimatorsEnabled();
        limit=leg==null?(low?15000:30000):(low?60000:300000);
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        bearing=getIntent().getFloatExtra("bearing",0);
        String json=getIntent().getStringExtra("flight");
        if(json!=null){
            try{parseRoute(json);}catch(Exception invalid){fail("当前路段无法引路，请核对地图");return;}
        }
        compass=new Compass(this,h->{});
        compass.declination=getIntent().getFloatExtra("declination",0);
        FrameLayout root=new FrameLayout(this);
        root.setOnApplyWindowInsetsListener((v,i)->{
            v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
            return i.consumeSystemWindowInsets();
        });
        surface=new GLSurfaceView(this);
        surface.setEGLContextClientVersion(2);
        surface.setPreserveEGLContextOnPause(true);
        surface.setRenderer(this);
        root.addView(surface);
        int index=getIntent().getIntExtra("character",0);
        character=index>=0&&index<NAMES.length?index:0;
        walking=getIntent().getBooleanExtra("walk",false);
        motion.configure(walking,character==0);
        landmark=getIntent().getStringExtra("landmark");
        if(landmark==null)landmark="";
        vibrate=getIntent().getBooleanExtra("haptics",true);
        preferStill=getIntent().getBooleanExtra("reduced",false);
        power=new PowerWatch(this,this::applyPower);
        applyPower(power.low);
        layer=new GuideLayer(this,character,reduced);
        root.addView(layer);
        LinearLayout ribbon=new LinearLayout(this);
        ribbon.setOrientation(LinearLayout.VERTICAL);
        ribbon.setBackgroundColor(0xed103934);
        ribbon.setPadding(dp(18),dp(16),dp(18),dp(14));
        TextView title=routeTitle=new TextView(this);
        title.setTextColor(0xffb4f4da);
        title.setTextSize(14);
        title.setMaxLines(2);
        title.setEllipsize(android.text.TextUtils.TruncateAt.END);
        String route="下一点约 "+Math.round(getIntent().getFloatExtra("distance",0))+" 米";
        title.setText(landmark.isEmpty()?route:route+" · 核对 "+landmark);
        ribbon.addView(title);
        status=new TextView(this);
        status.setPadding(0,dp(5),0,0);
        status.setTextSize(18);
        status.setTextColor(Color.WHITE);
        status.setText("请先停在安全处，切勿边走边看");
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        ribbon.addView(status);
        root.addView(ribbon,new FrameLayout.LayoutParams(-1,-2,Gravity.TOP));

        LinearLayout footer=new LinearLayout(this);
        footer.setOrientation(LinearLayout.VERTICAL);
        footer.setPadding(dp(14),dp(10),dp(14),dp(14));
        footer.setBackgroundColor(0xe6103934);
        TextView hint=new TextView(this);
        hint.setText(leg==null?"请自行核对现场标志，收起手机后再走":"留意脚下，切勿盯屏行走 · 路口请停下核对");
        hint.setTextSize(13);
        hint.setTextColor(Color.WHITE);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(0,0,0,dp(6));
        footer.addView(hint);
        Button choose=action("切换花灵 · "+NAMES[character]+"  ⇄",0xff264f48,Color.WHITE);
        choose.setOnClickListener(v->{
            if(stopped||failed)return;
            character=(character+1)%NAMES.length;
            layer.select(character,reduced);
            choose.setText("切换花灵 · "+NAMES[character]+"  ⇄");
            setResult(RESULT_CANCELED,selection());
        });
        footer.addView(choose,new LinearLayout.LayoutParams(-1,-2));
        LinearLayout actions=new LinearLayout(this);
        android.content.res.Configuration config=getResources().getConfiguration();
        boolean stacked=config.screenWidthDp<280||config.screenWidthDp<230*config.fontScale;
        if(stacked)actions.setOrientation(LinearLayout.VERTICAL);
        Button exit=action("返回地图",0xff264f48,Color.WHITE);
        exit.setOnClickListener(v->finish());
        actions.addView(exit,new LinearLayout.LayoutParams(stacked?-1:0,-2,stacked?0:1));
        confirm=action("我已停稳",0xffb7f4d7,0xff0c4236);
        confirm.setOnClickListener(v->{
            if(!stopped){
                choose.setVisibility(View.GONE);
                motion.configure(walking,character==0);
                stopped=true;
                if(vibrate)haptics.cue(v,"stop");
                hideGuidance();
                status.setText("原地缓慢转动手机，等待方向稳定");
            }else if(ready&&running&&!failed&&SystemClock.elapsedRealtime()-latestGuidance<=300&&currentHeading(SystemClock.elapsedRealtime())&&freshPosition(SystemClock.elapsedRealtime())){
                setResult(RESULT_OK,selection().putExtra("confirmed",true));
                finish();
            }else hideGuidance();
        });
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(stacked?-1:0,-2,stacked?0:1.3f);
        if(stacked)lp.topMargin=dp(6);else lp.leftMargin=dp(10);
        actions.addView(confirm,lp);
        footer.addView(actions);
        root.addView(footer,new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM));
        setContentView(root);
    }
    private Button action(String text,int color,int foreground){
        Button button=new Button(this);
        android.graphics.drawable.GradientDrawable background=new android.graphics.drawable.GradientDrawable();
        background.setCornerRadius(dp(20));background.setColor(color);
        button.setBackground(background);
        button.setMinHeight(dp(52));
        button.setSingleLine(false);
        button.setPadding(dp(4),dp(6),dp(4),dp(6));
        button.setTextColor(foreground);button.setTextSize(16);
        button.setText(text);
        button.setHapticFeedbackEnabled(vibrate);
        return button;
    }
    private boolean currentHeading(long now){
        Compass.Reading seed=compass.latest;
        return seed!=null&&seed.cameraFacing&&now-seed.timestamp<=400;
    }
    private void hideGuidance(){
        layer.clear();
        firstShown=0;
        ready=false;
        if(stopped&&confirm.isEnabled()){
            confirm.setText("正在对准");
            confirm.setEnabled(false);confirm.setAlpha(.6f);
        }
    }
    private Intent selection(){return new Intent().putExtra("index",character);}
    private void fail(String text){
        if(failed)return;
        failed=true;
        runOnUiThread(()->{
            setResult(RESULT_CANCELED,selection().putExtra("error",text));
            finish();
        });
    }
    private int availabilityChecks;
    private final Runnable retryAvailability=this::startSession;
    @Override public void onResume(){
        super.onResume();
        if(entered!=0){fail("已暂停方向核对，请重新确认位置");return;}
        availabilityChecks=0;
        startSession();
    }
    private void startSession(){
        if(failed||isFinishing()||isDestroyed()||running)return;
        if(checkSelfPermission(android.Manifest.permission.CAMERA)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
            fail("请先在设置中允许相机权限");return;
        }
        try{
            if(session==null){
                ArCoreApk.Availability availability=ArCoreApk.getInstance().checkAvailability(this);
                if(availability.isTransient()){
                    if(availabilityChecks++>=8){
                        fail("暂时无法确认 AR 服务状态，请按地图行走");return;
                    }
                    status.setText("正在检查 AR 服务，请先停稳");
                    handler.postDelayed(retryAvailability,250);
                    return;
                }
                if(availability!=ArCoreApk.Availability.SUPPORTED_INSTALLED){
                    fail("未检测到兼容的 Google Play AR 服务，请使用普通引导");return;
                }
                if(availabilityChecks>0)status.setText("请先停在安全处，切勿边走边看");
                session=new Session(this);
                Config config=session.getConfig();
                config.setPlaneFindingMode(Config.PlaneFindingMode.HORIZONTAL);
                config.setFocusMode(Config.FocusMode.AUTO);
                config.setLightEstimationMode(Config.LightEstimationMode.AMBIENT_INTENSITY);
                depthEnabled=session.isDepthModeSupported(Config.DepthMode.AUTOMATIC);
                if(depthEnabled)config.setDepthMode(Config.DepthMode.AUTOMATIC);
                try{session.configure(config);}
                catch(com.google.ar.core.exceptions.UnsupportedConfigurationException e){
                    if(!depthEnabled)throw e;
                    depthEnabled=false;
                    config.setDepthMode(Config.DepthMode.DISABLED);
                    session.configure(config);
                }
            }
            if(leg!=null&&!subscribe()){fail("需要精确定位，请查看地图");return;}
            session.resume();
            if(!compass.start()){session.pause();fail("设备缺少方向传感器，请使用地图");return;}

            freshFrame=entered=SystemClock.elapsedRealtime();
            running=true;
            power.start();
            handler.postDelayed(watchdog,250);
            surface.onResume();
        }catch(Exception|LinkageError e){fail("无法开启空间跟踪，请使用普通引导");}
    }
    @Override public void onPause(){
        handler.removeCallbacks(retryAvailability);
        if(locations!=null)try{locations.removeUpdates(this);}catch(SecurityException ignored){}
        if(power==null){super.onPause();return;}
        power.stop();
        handler.removeCallbacks(watchdog);
        hideGuidance();
        surface.onPause();
        compass.stop();
        clearAnchor();
        if(running){running=false;session.pause();}
        super.onPause();
    }
    @Override public void onDestroy(){
        if(layer!=null)layer.close();
        if(session!=null)session.close();
        super.onDestroy();
    }
    private static FloatBuffer buffer(float... arr){
        FloatBuffer f=ByteBuffer.allocateDirect(arr.length*4).order(ByteOrder.nativeOrder()).asFloatBuffer();
        f.put(arr);f.rewind();return f;
    }
    private static int shader(int type,String source){
        int id=glCreateShader(type);
        glShaderSource(id,source);glCompileShader(id);
        return id;
    }
    @Override public void onSurfaceCreated(GL10 g,EGLConfig c){
        int[] ids=new int[1];
        glGenTextures(1,ids,0);texture=ids[0];
        glBindTexture(GL_TEXTURE_EXTERNAL_OES,texture);
        glTexParameteri(GL_TEXTURE_EXTERNAL_OES,GL_TEXTURE_MIN_FILTER,GL_LINEAR);
        glTexParameteri(GL_TEXTURE_EXTERNAL_OES,GL_TEXTURE_MAG_FILTER,GL_LINEAR);
        program=glCreateProgram();
        glAttachShader(program,shader(GL_VERTEX_SHADER,"attribute vec2 p;attribute vec2 u;varying vec2 tc;void main(){gl_Position=vec4(p,0.,1.);tc=u;}"));
        glAttachShader(program,shader(GL_FRAGMENT_SHADER,"#extension GL_OES_EGL_image_external : require\nprecision mediump float;varying vec2 tc;uniform samplerExternalOES t;void main(){gl_FragColor=texture2D(t,tc);}"));
        glLinkProgram(program);
        position=glGetAttribLocation(program,"p");
        uv=glGetAttribLocation(program,"u");
        sampler=glGetUniformLocation(program,"t");
        if(position<0||uv<0||sampler<0)fail("设备无法显示相机画面");
    }
    @Override public void onSurfaceChanged(GL10 g,int w,int h){
        width=w;height=h;glViewport(0,0,w,h);
    }
    @Override public void onDrawFrame(GL10 g){
        if(!running||failed||texture==0||width==0||height==0)return;
        try{
            session.setDisplayGeometry(getWindowManager().getDefaultDisplay().getRotation(),width,height);
            session.setCameraTextureName(texture);
            Frame frame=session.update();
            if(frame.getTimestamp()==0||lastFrameTimestamp==frame.getTimestamp())return;
            lastFrameTimestamp=frame.getTimestamp();
            if(SystemClock.elapsedRealtime()-freshFrame>500){north.reset();motion.reset();clearAnchor();}
            freshFrame=SystemClock.elapsedRealtime();
            frame.transformCoordinates2d(Coordinates2d.OPENGL_NORMALIZED_DEVICE_COORDINATES,quad,Coordinates2d.TEXTURE_NORMALIZED,coords);
            glUseProgram(program);
            glActiveTexture(GL_TEXTURE0);glBindTexture(GL_TEXTURE_EXTERNAL_OES,texture);
            glUniform1i(sampler,0);
            glEnableVertexAttribArray(position);glEnableVertexAttribArray(uv);
            glVertexAttribPointer(position,2,GL_FLOAT,false,0,quad);
            glVertexAttribPointer(uv,2,GL_FLOAT,false,0,coords);
            glDrawArrays(GL_TRIANGLE_STRIP,0,4);
            update(frame);
        }catch(Exception|LinkageError e){fail("空间跟踪中断，请使用普通引导");}
    }
    private void clearAnchor(){
        if(anchor!=null){anchor.detach();anchor=null;motion.reset();lightTime=0;ambient=1;}
        animationStart=0;ground=null;lastLead=0;trace.reset();rebaseAfter=0;
    }
    private void waitFor(String text){
        clearAnchor();
        latestGuidance=0;
        if(previous.equals(text))return;
        previous=text;
        runOnUiThread(()->{
            if(!running||failed)return;
            hideGuidance();
            status.setText(text);
            if(stopped)layer.present(null,0,true);
        });
    }
    private void present(float[] xy,int frame,long time,Path occlusion){
        previous="";
        latestGuidance=time;
        final boolean waiting=leg!=null&&motion.waiting();
        runOnUiThread(()->{
            if(!running||failed)return;
            long now=SystemClock.elapsedRealtime();
            if(!freshPosition(now)||now-time>220||!currentHeading(now)||latestGuidance==0){hideGuidance();return;}
            if(firstShown==0){
                firstShown=now;
                if(vibrate)haptics.cue(layer,"align");
            }
            int turn=turnSoon&&leg!=null?leg.turn:0;
            if(now==firstShown||showingWait!=waiting||showingTurn!=turn){
                showingTurn=turn;
                showingWait=waiting;
                status.setTextColor(turn==0?Color.WHITE:0xffffdea0);
                status.setText(turn==-1?"↰  前方左转 · 减速停稳核对":turn==1?"↱  前方右转 · 减速停稳核对":
                    turn==2?"↶  前方折返 · 请停稳核对":leg==null?"已对准参考方向，请核对现场标志":
                    waiting?"我在前面等你 · 留意周围":"沿当前路段前进 · 注意观察周围");
            }
            if(!ready&&now-firstShown>=900){
                ready=true;
                confirm.setEnabled(true);confirm.setAlpha(1);
                confirm.setText(leg==null?"已核对，返回":walking?"结束带路":"结束领飞");
            }
            xy[GuideLayer.TURN]=turn;
            layer.present(xy,frame,false,occlusion);
        });
    }
    private boolean project(float x,float y,float z){
        point[0]=vp[0]*x+vp[4]*y+vp[8]*z+vp[12];
        point[1]=vp[1]*x+vp[5]*y+vp[9]*z+vp[13];
        point[3]=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];
        if(!(point[3]>.1f))return false;
        point[0]=width*(1+point[0]/point[3])/2;
        point[1]=height*(1-point[1]/point[3])/2;
        return Float.isFinite(point[0])&&Float.isFinite(point[1]);
    }
    private void update(Frame frame){
        long t=SystemClock.elapsedRealtime();
        Camera cam=frame.getCamera();
        if(!stopped){
            if(origin==null&&cam.getTrackingState()==TrackingState.TRACKING)origin=cam.getPose();
            waitFor("请先停在安全处，切勿边走边看");return;
        }
        if(!freshPosition(t)){motion.reset();waitFor("等待精确定位，请停稳核对路段");return;}
        if(cam.getTrackingState()!=TrackingState.TRACKING){
            trackingSince=0;north.reset();motion.reset();
            waitFor("轻轻左右移动手机，扫描有纹理的地面");return;
        }
        Pose eye=cam.getPose();
        if(origin==null)origin=eye;
        else if(leg==null&&Math.hypot(eye.tx()-origin.tx(),eye.tz()-origin.tz())>1.6){
            fail("位置发生变化，请停下重新定位");return;
        }
        if(trackingSince==0)trackingSince=t;
        Compass.Reading sample=compass.latest;
        if(sample==null||!sample.cameraFacing||t-sample.timestamp>400){
            north.reset();motion.reset();waitFor("请斜向前方，远离磁性物体并校准罗盘");return;
        }
        float[] axis=eye.getZAxis();
        double yaw=Math.toDegrees(Math.atan2(-axis[0],axis[2]));
        if(Math.hypot(axis[0],axis[2])<.45||!north.update(sample.timestamp,sample.heading,yaw)||t-trackingSince<650){
            motion.reset();waitFor("请稳住手机，等待方向稳定");return;
        }
        double target=north.yaw(leg==null?bearing:course);
        double error=Direction.delta(Math.toDegrees(target),yaw);
        int state=leg!=null&&anchor!=null&&Math.abs(error)<22?
                GuideMotion.ALIGN:motion.check(t,eye.tx(),eye.tz(),yaw,error);
        if(state!=GuideMotion.ALIGN){
            if(state==GuideMotion.LEFT||state==GuideMotion.RIGHT){
                waitFor(Math.abs(error)>160?"请原地缓慢转动镜头，寻找参考方向":
                    state==GuideMotion.LEFT?"原地向左转动镜头":"原地向右转动镜头");
            }else waitFor("请站定并稳住手机，保持对准");
            return;
        }
        if(anchor==null){
            for(HitResult hit:frame.hitTest(width*.5f,height*.61f)){
                if(!(hit.getTrackable() instanceof Plane))continue;
                Plane plane=(Plane)hit.getTrackable();
                Pose p=hit.getHitPose();
                float drop=eye.ty()-p.ty();
                if(plane.getTrackingState()==TrackingState.TRACKING&&plane.getSubsumedBy()==null&&
                     plane.getType()==Plane.Type.HORIZONTAL_UPWARD_FACING&&plane.isPoseInPolygon(p)&&
                     drop>.8f&&drop<2.2f&&hit.getDistance()<4&&hit.getDistance()>1.3f){
                    anchor=hit.createAnchor();ground=plane;break;
                }
            }
        }
        if(anchor==null){waitFor("将圆环对准前方约两米的平坦地面");return;}
        if(anchor.getTrackingState()!=TrackingState.TRACKING){waitFor("正在重新识别地面");return;}
        Pose p=anchor.getPose();
        while(ground.getSubsumedBy()!=null)ground=ground.getSubsumedBy();
        if(ground.getTrackingState()!=TrackingState.TRACKING||
            !trace.update(t,eye.tx(),eye.ty(),eye.tz(),p.tx(),p.ty(),p.tz(),ground.getCenterPose().ty())){
            waitFor("请停稳，重新扫描路面");return;
        }
        float ax=p.tx(),az=p.tz();
        p=Pose.makeTranslation(ax,trace.floor,az);
        if(animationStart==0)animationStart=t;
        long elapsed=t-animationStart;
        boolean still=reduced;
        float flow=motion.flow(t,turnSoon&&leg!=null?leg.turn:0,still);
        int clip=motion.projectedClip(elapsed,still,0);
        float drift=0;
        if(leg!=null){
            int cue=Math.abs(error)<=12&&fixAt!=0&&t-fixAt<=2400?invitation:GuideMotion.QUIET;
            int moving=motion.glide(t,trace.x,trace.z,Math.toDegrees(target),still,cue,leg.turn==0);
            target=motion.course();
            clip=motion.projectedClip(elapsed,still,moving);
            drift=motion.drift;
            float lead=motion.lead;
            float sn=(float)Math.sin(target),cs=(float)Math.cos(target);
            float ox=motion.centerX+trace.originX,oz=motion.centerZ+trace.originZ;
            if(Math.hypot(ox-eye.tx(),oz-eye.tz())>.65){
                motion.reset();waitFor("位置跳动，请停稳重新确认路面");return;
            }
            // Start on a smaller patch and ease outward as the plane expands.
            while(lead>1.65f&&!ground.isPoseInPolygon(
                    Pose.makeTranslation(ox+lead*sn,p.ty(),oz-lead*cs)))lead-=.10f;
            if(lead<=1.65f){waitFor("请停稳，将镜头对准前方平坦路面");return;}
            if(lastLead>0){
                if(lastLead-lead>.12f+.002f*(t-lastLeadTime)){
                    waitFor("请停稳，重新扫描前方地面");return;
                }
                lead=Math.min(lead,lastLead+.001f*(t-lastLeadTime));
            }
            lastLead=lead;lastLeadTime=t;
            p=Pose.makeTranslation(ox+lead*sn,p.ty(),oz-lead*cs);
            if(!ground.isPoseInPolygon(p)){waitFor("请停稳，将镜头对准前方平坦路面");return;}
        }
        float x=(float)Math.sin(target),z=-(float)Math.cos(target);
        cam.getProjectionMatrix(projection,0,.1f,20);
        cam.getViewMatrix(view,0);
        Matrix.multiplyMM(vp,0,projection,0,view,0);
        float[] xy=new float[GuideLayer.LIGHTS+9];
        for(int i=0;i<ARROW.length;i+=2){
            float right=ARROW[i],ahead=ARROW[i+1];
            if(!project(p.tx()+ahead*x-right*z,p.ty()+.02f,p.tz()+ahead*z+right*x)||
                point[0]<width*.04f||point[0]>width*.96f||point[1]<height*.2f||point[1]>height*.81f){
                waitFor("请重新对准前方地面");return;
            }
            xy[i]=point[0];xy[i+1]=point[1];
        }
        // Project each point independently on the same plane as the shaft.
        if(flow>=0)for(int i=0;i<3;i++){
            float phase=(flow+i/3f)%1,d=-.40f+.74f*phase;
            if(project(p.tx()+d*x,p.ty()+.02f,p.tz()+d*z)){
                int j=GuideLayer.LIGHTS+3*i;
                xy[j]=point[0];xy[j+1]=point[1];xy[j+2]=(float)Math.sin(phase*Math.PI);
            }
        }
        float ahead=leg==null?.05f+.65f*motion.approach(elapsed,still):walking?.05f:.05f+.21f*motion.approach(elapsed,still);
        float fx=p.tx()+ahead*x-drift*z,fz=p.tz()+ahead*z+drift*x;
        if(leg!=null&&walking){
            if(!motion.place(t,trace.originX,trace.originZ,fx,fz,still)){
                waitFor("位置跳动，请停稳重新确认路面");return;
            }
            fx=motion.footX;fz=motion.footZ;
            if(elapsed>=GuideMotion.STEP_START)clip=motion.contactClip(clip,still);
        }
        if(!ground.isPoseInPolygon(Pose.makeTranslation(fx,p.ty(),fz))){
            waitFor("请补扫花灵脚下的地面");return;
        }
        // Transfer to a nearby anchor without restarting the gait.
        if(leg!=null&&Math.hypot(fx-ax,fz-az)>4.5&&t>=rebaseAfter){
            rebaseAfter=t+1500;
            try{
                Anchor next=ground.createAnchor(p);
                if(next.getTrackingState()==TrackingState.TRACKING){
                    Pose q=next.getPose();
                    trace.rebase(q.tx(),q.ty(),q.tz());
                    anchor.detach();anchor=next;
                }else next.detach();
            }catch(com.google.ar.core.exceptions.ResourceExhaustedException ignored){
                // Retain the existing valid anchor.
            }
        }
        if(!project(fx,p.ty(),fz)){waitFor("请重新对准前方地面");return;}
        xy[GuideLayer.FOOT_X]=point[0];
        xy[GuideLayer.FOOT_Y]=point[1];
        float soleDepth=point[3];
        if(!project(fx,p.ty()+.78f,fz)){waitFor("请重新对准前方地面");return;}
        float h=xy[GuideLayer.FOOT_Y]-point[1];
        h=Math.min(Math.min(h,height*.29f),xy[GuideLayer.FOOT_Y]-height*.18f);
        h=Math.min(h,Math.min(xy[GuideLayer.FOOT_X],width-xy[GuideLayer.FOOT_X])*2.45f);
        if(h<height*.08f){waitFor("请重新对准前方地面");return;}
        xy[GuideLayer.HEIGHT]=h;
        xy[17]=walking?0:(1-motion.descent(elapsed,still))*(leg==null?.085f:motion.lift);
        xy[18]=leg==null?0:motion.bank;
        xy[19]=walking?1:0;
        LightEstimate light=frame.getLightEstimate();
        float intensity=light.getState()==LightEstimate.State.VALID?light.getPixelIntensity():Float.NaN;
        xy[20]=ambient=GuideMotion.exposure(ambient,intensity,t-lightTime);
        lightTime=t;
        Path mask=depthEnabled?DepthMask.read(frame,xy,soleDepth,point[3]):null;
        present(xy,clip,t,mask);
    }
}
