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
    private boolean running;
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
        status.setBackgroundColor(0xda143b39);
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
            running=true;
            compass.start();
            entered=SystemClock.elapsedRealtime();
            surface.onResume();
        }catch(Exception|LinkageError e){fail("无法开启空间跟踪，请使用普通引导");}
    }
    @Override public void onPause(){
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
            if(frame.getTimestamp()==0)return;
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
        runOnUiThread(()->{
            if(changed)status.setText(getIntent().getStringExtra("label")+" · 约"+Math.round(getIntent().getFloatExtra("distance",0))+"米\n"+text+"\n请站在安全处，收起手机后再行走");
            layer.xy=xy;layer.invalidate();
        });
    }
    private void update(Frame frame){
        long t=SystemClock.elapsedRealtime();
        if(t-entered>45000){fail("方向核对已超时，请重新确认路线");return;}
        Camera cam=frame.getCamera();
        if(cam.getTrackingState()!=TrackingState.TRACKING){
            clearAnchor();show("轻轻左右移动手机，扫描有纹理的地面",null);return;
        }
        if(!compass.cameraFacing||t-compass.last>1200){
            clearAnchor();show("请斜向前方，远离磁性物体并校准罗盘",null);return;
        }
        Pose eye=cam.getPose();
        if(anchor==null){
            for(HitResult hit:frame.hitTest(width*.5f,height*.61f)){
                if(!(hit.getTrackable() instanceof Plane))continue;
                Plane plane=(Plane)hit.getTrackable();
                Pose p=hit.getHitPose();
                float drop=eye.ty()-p.ty();
                if(plane.getType()==Plane.Type.HORIZONTAL_UPWARD_FACING&&plane.isPoseInPolygon(p)
                     &&drop>.65f&&drop<2.2f&&hit.getDistance()<4){
                    anchor=hit.createAnchor();break;
                }
            }
        }
        if(anchor==null){show("让前方两米左右的地面落在画面中央",null);return;}
        if(anchor.getTrackingState()!=TrackingState.TRACKING){clearAnchor();show("正在重新识别地面",null);return;}
        Pose p=anchor.getPose();
        float[] forward=eye.getZAxis();
        double yaw=Math.atan2(-forward[0],forward[2])+Math.toRadians(bearing-compass.heading);
        float x=(float)Math.sin(yaw),z=-(float)Math.cos(yaw);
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
        show("请停步核对方向",xy);
    }
}

