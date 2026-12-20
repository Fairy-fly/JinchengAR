package cn.jincheng.guide;

import android.app.Activity;
import android.content.Intent;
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

/** One short, stationary direction check. Never extrapolate a route beyond the local plane. */
public final class GuideActivity extends Activity implements GLSurfaceView.Renderer {
    private Session session;
    private Compass compass;
    private GLSurfaceView surface;
    private Layer layer;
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
            if(now-entered>limit){fail("方向核对已结束，请重新确认位置");return;}
            if(now-freshFrame>750){layer.xy=null;layer.invalidate();}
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
    private final class Layer extends View {
        final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
        final Path arrow=new Path();
        float[] xy;
        Layer(){super(GuideActivity.this);}
        @Override protected void onDraw(Canvas c){
            if(xy==null)return;
            arrow.reset();
            arrow.moveTo(xy[0],xy[1]);
            for(int i=2;i<xy.length;i+=2)arrow.lineTo(xy[i],xy[i+1]);
            arrow.close();
            paint.setStyle(Paint.Style.FILL);
            paint.setColor(0xff12a389);
            c.drawPath(arrow,paint);
            paint.setStyle(Paint.Style.STROKE);
            paint.setStrokeJoin(Paint.Join.ROUND);
            paint.setStrokeWidth(dp(3));
            paint.setColor(Color.WHITE);
            c.drawPath(arrow,paint);
        }
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        bearing=getIntent().getFloatExtra("bearing",0);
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
        layer=new Layer();
        root.addView(layer);
        status=new TextView(this);
        status.setPadding(dp(18),dp(16),dp(18),dp(16));
        status.setGravity(Gravity.CENTER);
        status.setTextSize(17);
        status.setTextColor(Color.WHITE);
        status.setText("请停在安全处，等待相机与罗盘校准");
        LinearLayout ribbon=new LinearLayout(this);
        ribbon.setGravity(Gravity.CENTER_VERTICAL);
        ribbon.setBackgroundColor(0xda143b39);
        status.setBackgroundColor(Color.TRANSPARENT);
        int index=getIntent().getIntExtra("character",0);
        try(java.io.InputStream stream=getAssets().open("characters/"+index+"-face.webp")){
            ImageView face=new ImageView(this);
            face.setImageBitmap(BitmapFactory.decodeStream(stream));
            face.setContentDescription("随行伙伴");
            ribbon.setPadding(dp(12),0,0,0);
            ribbon.addView(face,dp(62),dp(62));
        }catch(java.io.IOException ignored){}
        ribbon.addView(status,new LinearLayout.LayoutParams(0,-2,1));
        root.addView(ribbon,new FrameLayout.LayoutParams(-1,-2,Gravity.TOP));
        Button exit=new Button(this);
        exit.setText("结束方向核对，返回路线");
        exit.setOnClickListener(v->finish());
        FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(-1,dp(58),Gravity.BOTTOM);
        lp.setMargins(dp(16),0,dp(16),dp(20));
        root.addView(exit,lp);
        setContentView(root);
    }
    private void fail(String text){
        if(failed)return;
        failed=true;
        runOnUiThread(()->{
            setResult(RESULT_CANCELED,new Intent().putExtra("error",text));
            finish();
        });
    }
    @Override public void onResume(){
        super.onResume();
        if(entered!=0){fail("已暂停方向核对，请重新确认位置");return;}
        if(checkSelfPermission(android.Manifest.permission.CAMERA)!=android.content.pm.PackageManager.PERMISSION_GRANTED){
            fail("请先在设置中允许相机权限");return;
        }
        try{
            if(session==null){
                if(ArCoreApk.getInstance().checkAvailability(this)!=ArCoreApk.Availability.SUPPORTED_INSTALLED){
                    fail("未检测到兼容的 Google Play AR 服务，请使用普通引导");return;
                }
                session=new Session(this);
                Config config=session.getConfig();
                config.setPlaneFindingMode(Config.PlaneFindingMode.HORIZONTAL);
                config.setFocusMode(Config.FocusMode.AUTO);
                session.configure(config);
            }
            session.resume();
            if(!compass.start()){session.pause();fail("设备缺少方向传感器，请使用地图");return;}
            limit=new PowerWatch(this,low->{}).read()?15000:30000;
            freshFrame=entered=SystemClock.elapsedRealtime();
            running=true;
            handler.postDelayed(watchdog,250);
            surface.onResume();
        }catch(Exception|LinkageError e){fail("无法开启空间跟踪，请使用普通引导");}
    }
    @Override public void onPause(){
        handler.removeCallbacks(watchdog);
        layer.xy=null;layer.invalidate();
        surface.onPause();
        compass.stop();
        clearAnchor();
        if(running){running=false;session.pause();}
        super.onPause();
    }
    @Override public void onDestroy(){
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
        if(!running||failed)return;
        try{
            session.setDisplayGeometry(getWindowManager().getDefaultDisplay().getRotation(),width,height);
            session.setCameraTextureName(texture);
            Frame frame=session.update();
            if(frame.getTimestamp()==0||lastFrameTimestamp==frame.getTimestamp())return;
            lastFrameTimestamp=frame.getTimestamp();
            if(SystemClock.elapsedRealtime()-freshFrame>750){north.reset();clearAnchor();}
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
    private void clearAnchor(){if(anchor!=null){anchor.detach();anchor=null;}}
    private void show(String text,float[] xy){
        if(previous.equals(text)&&xy==null)return;
        boolean changed=!previous.equals(text);previous=text;
        long when=SystemClock.elapsedRealtime();
        runOnUiThread(()->{
            if(!running||failed)return;
            if(changed)status.setText("下一点约 "+Math.round(getIntent().getFloatExtra("distance",0))+" 米 · 路线参考\n"+text+"\n请站在安全处，收起手机后再行走");
            if(xy!=null&&SystemClock.elapsedRealtime()-when>220){layer.xy=null;layer.invalidate();return;}
            layer.xy=xy;layer.invalidate();
        });
    }
    private void update(Frame frame){
        long t=SystemClock.elapsedRealtime();
        Camera cam=frame.getCamera();
        if(cam.getTrackingState()!=TrackingState.TRACKING){
            trackingSince=0;north.reset();clearAnchor();
            show("轻轻左右移动手机，扫描有纹理的地面",null);return;
        }
        Pose eye=cam.getPose();
        if(origin==null)origin=eye;
        else if(Math.hypot(eye.tx()-origin.tx(),eye.tz()-origin.tz())>1.6){
            fail("位置发生变化，请停下重新定位");return;
        }
        if(trackingSince==0)trackingSince=t;
        Compass.Reading sample=compass.latest;
        if(sample==null||!sample.cameraFacing||t-sample.timestamp>400){
            north.reset();clearAnchor();show("请斜向前方，远离磁性物体并校准罗盘",null);return;
        }
        float[] axis=eye.getZAxis();
        // ARCore camera looks down its local -Z axis. Camera north is yaw 0 in the -Z direction.
        double yaw=Math.toDegrees(Math.atan2(-axis[0],axis[2]));
        if(Math.hypot(axis[0],axis[2])<.45||!north.update(sample.timestamp,sample.heading,yaw)||
            t-trackingSince<650){
            clearAnchor();show("请稳住手机，等待方向稳定",null);return;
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
                    anchor=hit.createAnchor();break;
                }
            }
        }
        if(anchor==null){show("让前方两米左右的地面落在画面中央",null);return;}
        if(anchor.getTrackingState()!=TrackingState.TRACKING){clearAnchor();show("正在重新识别地面",null);return;}
        Pose p=anchor.getPose();
        double target=north.yaw(bearing);
        float x=(float)Math.sin(target),z=-(float)Math.cos(target);
        cam.getProjectionMatrix(projection,0,.1f,20);
        cam.getViewMatrix(view,0);
        Matrix.multiplyMM(vp,0,projection,0,view,0);
        float[] xy=new float[ARROW.length];
        for(int i=0;i<xy.length;i+=2){
            float right=ARROW[i],ahead=ARROW[i+1];
            float[] world={p.tx()+ahead*x-right*z,p.ty()+.02f,p.tz()+ahead*z+right*x,1};
            Matrix.multiplyMV(point,0,vp,0,world,0);
            if(point[3]<.1||Math.abs(point[0])>point[3]||Math.abs(point[1])>point[3]*.8){
                clearAnchor();show("重新对准前方地面",null);return;
            }
            xy[i]=width*(1+point[0]/point[3])/2;
            xy[i+1]=height*(1-point[1]/point[3])/2;
        }
        show("箭头仅表示朝向，请核对现场标志",xy);
    }
}


