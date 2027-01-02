package br.com.ritmo.fitness;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net";
    private static final String HOME=ORIGIN+"/assets/index.html";
    private static final int PERMS=71, PICK=72, SAVE=73;
    private WebView web;
    private boolean visible, permissionResult;
    private String pendingOwner,pendingKind,pendingExport;
    private boolean pendingAutoPause,pendingVoice;
    private ValueCallback<Uri[]> fileCallback;
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        web=new WebView(this);setContentView(web);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setGeolocationEnabled(false);
        s.setSupportMultipleWindows(false);
        WebView.setWebContentsDebuggingEnabled(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        WebViewAssetLoader assets=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                Uri uri=req.getUrl();
                if("https".equals(uri.getScheme())&&"appassets.androidplatform.net".equals(uri.getHost())){
                    WebResourceResponse resource=assets.shouldInterceptRequest(uri);
                    if(resource!=null)return resource;
                    return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
                }
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                Uri uri=request.getUrl();
                if(internal(uri))return false;
                if(request.isForMainFrame()&&"https".equals(uri.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException ignored){}
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(fileCallback!=null)fileCallback.onReceiveValue(null);fileCallback=cb;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("application/json").addCategory(Intent.CATEGORY_OPENABLE);
                try{startActivityForResult(pick,PICK);return true;}catch(ActivityNotFoundException e){fileCallback=null;cb.onReceiveValue(null);return true;}
            }
        });
        web.addJavascriptInterface(new Bridge(),"RitmoAndroid");
        if(saved==null||web.restoreState(saved)==null)web.loadUrl(HOME);
    }
    private static boolean internal(Uri u){return "https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443)&&"/assets/index.html".equals(u.getPath());}
    private boolean ready(){return visible&&web!=null&&web.getUrl()!=null&&internal(Uri.parse(web.getUrl()));}
    @Override protected void onResume(){super.onResume();visible=true;web.onResume();if(permissionResult){permissionResult=false;web.post(()->launch());}}
    @Override protected void onPause(){visible=false;web.onPause();super.onPause();}
    @Override protected void onSaveInstanceState(Bundle b){web.saveState(b);super.onSaveInstanceState(b);}
    @Override public void onBackPressed(){if(web.canGoBack())web.goBack();else moveTaskToBack(true);}
    @Override protected void onDestroy(){if(fileCallback!=null)fileCallback.onReceiveValue(null);if(web!=null){web.removeJavascriptInterface("RitmoAndroid");web.destroy();}super.onDestroy();}
    private String scope(String key){
        if(key==null||key.length()==0||key.length()>280)return "";
        try{byte[] digest=MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.UTF_8));StringBuilder b=new StringBuilder();for(byte x:digest)b.append(String.format(Locale.ROOT,"%02x",x&255));return b.toString();}
        catch(Exception e){return "";}
    }
    private boolean sameOwner(String owner){return !owner.isEmpty()&&owner.equals(TrackingService.read(this).optString("owner"));}
    private void message(String text){Toast.makeText(this,text,Toast.LENGTH_LONG).show();}
    private void requestStart(String owner,String kind,boolean autoPause,boolean voice){
        if(!ready()||owner.isEmpty()||TrackingService.live||TrackingService.launching)return;
        JSONObject previous=TrackingService.read(this);
        if(previous.has("owner")&&!owner.equals(previous.optString("owner"))){message("Há uma atividade pendente de outro perfil.");return;}
        if("finished".equals(previous.optString("phase"))){message("Revise o treino finalizado antes de iniciar outro.");return;}
        new AlertDialog.Builder(this).setTitle("Monitorar atividade?")
            .setMessage("O Ritmo usará GPS e o sensor de passos disponíveis durante a sessão, inclusive com a tela bloqueada. Uma notificação mostrará quando estiver ativo. Finalize ao terminar. O trajeto fica no rascunho deste aparelho. Ao finalizar, você decide se deseja incluir o percurso no histórico e na sincronização.")
            .setNegativeButton("Cancelar",null).setPositiveButton("Continuar",(d,w)->{
                pendingOwner=owner;pendingKind=kind;pendingAutoPause=autoPause;pendingVoice=voice;
                ArrayList<String> perms=new ArrayList<>();
                if(!TrackingService.locationAllowed(this)){perms.add(Manifest.permission.ACCESS_FINE_LOCATION);perms.add(Manifest.permission.ACCESS_COARSE_LOCATION);}
                if(Build.VERSION.SDK_INT>=29&&!TrackingService.stepAllowed(this))perms.add(Manifest.permission.ACTIVITY_RECOGNITION);
                if(Build.VERSION.SDK_INT>=33&&!TrackingService.permitted(this,Manifest.permission.POST_NOTIFICATIONS))perms.add(Manifest.permission.POST_NOTIFICATIONS);
                if(!perms.isEmpty())requestPermissions(perms.toArray(new String[0]),PERMS);else launch();
            }).show();
    }
    private void launch(){
        if(!ready()||pendingOwner==null)return;
        if(Build.VERSION.SDK_INT>=33&&!TrackingService.permitted(this,Manifest.permission.POST_NOTIFICATIONS)){
            message("Permita notificações para acompanhar e finalizar o treino.");pendingOwner=null;return;
        }
        if(!TrackingService.locationAllowed(this)&&!TrackingService.stepAllowed(this)){
            message("Permita localização precisa ou atividade física.");pendingOwner=null;return;
        }
        Intent i=new Intent(this,TrackingService.class).setAction(TrackingService.START).putExtra("owner",pendingOwner).putExtra("kind",pendingKind).putExtra("autoPause",pendingAutoPause).putExtra("voice",pendingVoice);
        pendingOwner=null;
        try{TrackingService.error="";TrackingService.launching=true;startForegroundService(i);}catch(Exception e){TrackingService.launching=false;TrackingService.error="Não foi possível iniciar em segundo plano.";}
    }
    @Override public void onRequestPermissionsResult(int code,String[] p,int[] g){
        super.onRequestPermissionsResult(code,p,g);
        if(code==74){message(Reminders.allowed(this)?"Lembretes ativados.":"Ative as notificações do Ritmo nas configurações do Android.");return;}
        if(code==PERMS){permissionResult=true;web.post(()->{if(ready()&&permissionResult){permissionResult=false;launch();}});}
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==PICK&&fileCallback!=null){Uri[] value=result==RESULT_OK&&data!=null&&data.getData()!=null?new Uri[]{data.getData()}:null;fileCallback.onReceiveValue(value);fileCallback=null;}
        if(req==SAVE){String json=pendingExport;pendingExport=null;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&json!=null)try(java.io.OutputStream out=getContentResolver().openOutputStream(data.getData())){if(out!=null)out.write(json.getBytes(StandardCharsets.UTF_8));message("Backup salvo.");}catch(Exception e){message("Não foi possível gravar o backup.");}}
    }
    private final class Bridge {
        @JavascriptInterface public String reminders(){
            SharedPreferences p=Reminders.prefs(MainActivity.this);
            return p.getString("water","08:00,10:00,14:00,16:00,18:00,20:00")+"|"+p.getString("food","07:00,12:00,16:30,19:30")+"|"+p.contains("water")+"|"+Reminders.allowed(MainActivity.this);
        }
        @JavascriptInterface public void saveReminders(String water,String food){
            runOnUiThread(()->{
                if(!ready())return;
                try{
                    String w=Reminders.clean(water), f=Reminders.clean(food);
                    Reminders.prefs(MainActivity.this).edit().putString("water",w).putString("food",f).apply();
                    Reminders.schedule(MainActivity.this);
                    if(w.isEmpty()&&f.isEmpty()){message("Lembretes desativados.");return;}
                    if(Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED){
                        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},74);
                    }else message(Reminders.allowed(MainActivity.this)?"Lembretes salvos.":"Ative as notificações do Ritmo no Android.");
                }catch(IllegalArgumentException e){message("Confira os horários. Use até 12 por categoria.");}
            });
        }
        @JavascriptInterface public String snapshot(String key){String owner=scope(key);return owner.isEmpty()?"{}":TrackingService.snapshot(MainActivity.this,owner).toString();}
        @JavascriptInterface public void start(String key,String kind,boolean autoPause,boolean voice){
            String owner=scope(key);String type=Arrays.asList("Corrida leve","Caminhada","Corrida + caminhada","Corrida contínua").contains(kind)?kind:"Corrida leve";
            runOnUiThread(()->requestStart(owner,type,autoPause,voice));
        }
        @JavascriptInterface public void pause(String key){String owner=scope(key);runOnUiThread(()->{if(ready()&&sameOwner(owner)&&TrackingService.live)startService(new Intent(MainActivity.this,TrackingService.class).setAction(TrackingService.PAUSE));});}
        @JavascriptInterface public void finish(String key){String owner=scope(key);runOnUiThread(()->{
            if(!ready()||!sameOwner(owner))return;
            if(TrackingService.live)startService(new Intent(MainActivity.this,TrackingService.class).setAction(TrackingService.FINISH));
            else{JSONObject d=TrackingService.read(MainActivity.this);if("paused".equals(d.optString("phase"))){TrackingService.put(d,"phase","finished");TrackingService.write(MainActivity.this,d);}}
        });}
        @JavascriptInterface public void discard(String key){String owner=scope(key);runOnUiThread(()->{if(ready()&&sameOwner(owner)&&!TrackingService.live&&!TrackingService.launching){TrackingService.write(MainActivity.this,new JSONObject());TrackingService.error="";}});}
        @JavascriptInterface public void exportBackup(String name,String json){
            if(json==null||json.length()>8_000_000)return;
            runOnUiThread(()->{if(!ready()||pendingExport!=null)return;pendingExport=json;
                Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"ritmo-backup.json");
                try{startActivityForResult(i,SAVE);}catch(ActivityNotFoundException e){pendingExport=null;message("Não foi possível abrir o seletor de arquivos.");}
            });
        }
    }
}
