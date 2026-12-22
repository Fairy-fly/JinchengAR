package cn.jincheng.guide;

import android.content.res.AssetManager;
import android.graphics.*;
import android.os.*;
import android.util.LruCache;
import android.view.View;
import java.io.*;

/** One decode in flight. Never read or decompress artwork in the render loop. */
final class SpiritFrames {
    private final AssetManager assets;
    private final View target;
    private final int character;
    private final HandlerThread worker=new HandlerThread("guide-frames",android.os.Process.THREAD_PRIORITY_BACKGROUND);
    private final Handler decode;
    private final LruCache<Integer,Bitmap> cache=new LruCache<Integer,Bitmap>(1536*1024){
        @Override protected int sizeOf(Integer key,Bitmap image){return image.getAllocationByteCount();}
    };
    private boolean busy,missing;
    private volatile boolean closed;
    private Bitmap current;
    private int currentPose;
    int displayedPose(){return currentPose;}
    private final float[] soles=new float[70];
    float contact(){
        return currentPose>0&&currentPose<soles.length&&soles[currentPose]>0?soles[currentPose]:.9375f;
    }
    // Read only the lower margin on the decoder thread. Use decoded pixels
    // so the low-memory and normal-resolution variants land equally well.
    private static float contactOf(Bitmap image){
        int h=image.getHeight(),w=image.getWidth();
        int[] row=new int[w];
        for(int y=h-1;y>h*.84f;y--){
            image.getPixels(row,0,w,0,y,w,1);
            for(int p:row)if((p>>>24)>=32)return (y+1f)/h;
        }
        return .9375f;
    }
    private final boolean small;

    SpiritFrames(View target,int character,boolean small){
        this.assets=target.getResources().getAssets();
        this.character=character;
        this.target=target;
        this.small=small;
        worker.start();
        decode=new Handler(worker.getLooper());
    }
    void close(){
        closed=true;current=null;
        cache.evictAll();
        worker.quitSafely();
    }
    private Bitmap load(String file,int sample){
        try(InputStream stream=assets.open(file)){
            BitmapFactory.Options opt=new BitmapFactory.Options();
            opt.inSampleSize=sample;
            opt.inScaled=false;
            return BitmapFactory.decodeStream(stream,null,opt);
        }catch(IOException|RuntimeException unavailable){return null;}
    }
    Bitmap frame(int n){
        if(closed||missing)return current;
        Bitmap found=cache.get(n);
        if(found!=null){current=found;currentPose=n;return current;}
        if(busy)return current;
        busy=true;
        decode.post(()->{
            if(closed)return;
            Bitmap bitmap=null;
            float sole=0;
            boolean fallback=false;
            try{
                bitmap=load("characters/rear/"+character+"/"+n+".webp",small?4:2);
                if(bitmap!=null&&character!=0&&n>0&&n<soles.length)sole=contactOf(bitmap);
                if(bitmap==null){
                    fallback=true;
                    bitmap=load("characters/"+character+"/1.webp",4);
                }
            }catch(OutOfMemoryError exhausted){fallback=true;}
            final Bitmap image=bitmap;
            final float contact=sole;
            final boolean freeze=fallback;
            target.post(()->{
                if(closed)return;
                busy=false;
                if(image!=null){
                    current=image;
                    currentPose=freeze?0:n;
                    if(contact>0)soles[n]=contact;
                    cache.put(n,image);
                    target.invalidate();
                }
                missing=freeze;
            });
        });
        return current;
    }
}

