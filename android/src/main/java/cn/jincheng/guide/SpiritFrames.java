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
            boolean fallback=false;
            try{
                bitmap=load("characters/rear/"+character+"/"+n+".webp",small?4:2);
                if(bitmap==null){
                    fallback=true;
                    bitmap=load("characters/"+character+"/1.webp",4);
                }
            }catch(OutOfMemoryError exhausted){fallback=true;}
            final Bitmap image=bitmap;
            final boolean freeze=fallback;
            target.post(()->{
                if(closed)return;
                busy=false;
                if(image!=null){
                    current=image;
                    currentPose=freeze?0:n;
                    cache.put(n,image);
                    target.invalidate();
                }
                missing=freeze;
            });
        });
        return current;
    }
}

