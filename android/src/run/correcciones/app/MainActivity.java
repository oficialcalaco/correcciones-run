package run.correcciones.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** Muestra la app, que va entera dentro del APK (carpeta assets/www), y le presta lo que solo da el sistema. */
public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net"; // dominio reservado para contenido local
  private static final int PICK = 1;
  private WebView web;
  private ValueCallback<Uri[]> pending;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setTextZoom(100);
    web.addJavascriptInterface(new Bridge(), "Native");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        return HOST.equals(u.getHost()) ? asset(u.getPath()) : null;
      }
      public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* sin navegador */ }
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (pending != null) pending.onReceiveValue(null);
        pending = cb;
        Intent i;
        if (p.isCaptureEnabled()) {
          i = new Intent(MediaStore.ACTION_VIDEO_CAPTURE);
          i.putExtra(MediaStore.EXTRA_VIDEO_QUALITY, 1);
        } else {
          i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("video/*");
        }
        try { startActivityForResult(i, PICK); }
        catch (ActivityNotFoundException e) {
          pending = null;
          cb.onReceiveValue(null);
          Toast.makeText(MainActivity.this, "No encuentro una app para abrir vídeos", Toast.LENGTH_LONG).show();
        }
        return true;
      }
    });
    web.loadUrl("https://" + HOST + "/index.html");
  }

  private WebResourceResponse asset(String path) {
    if (path == null || path.equals("/")) path = "/index.html";
    try {
      return new WebResourceResponse(mime(path), text(path) ? "utf-8" : null, getAssets().open("www" + path));
    } catch (IOException e) {
      WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
      r.setStatusCodeAndReasonPhrase(404, "Not Found");
      return r;
    }
  }
  private static boolean text(String p) { return p.endsWith(".html") || p.endsWith(".js") || p.endsWith(".json") || p.endsWith(".txt"); }
  private static String mime(String p) {
    if (p.endsWith(".html")) return "text/html";
    if (p.endsWith(".js")) return "text/javascript";
    if (p.endsWith(".json")) return "application/json";
    if (p.endsWith(".wasm")) return "application/wasm";
    if (p.endsWith(".woff2")) return "font/woff2";
    if (p.endsWith(".txt")) return "text/plain";
    return "application/octet-stream";
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    super.onActivityResult(code, result, data);
    if (code != PICK || pending == null) return;
    Uri u = result == RESULT_OK && data != null ? data.getData() : null;
    pending.onReceiveValue(u == null ? null : new Uri[] {u});
    pending = null;
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){document.getElementById('dx').click();return 1}if(scrollY>300){scrollTo({top:0,behavior:'smooth'});return 1}return 0})()", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"1".equals(v)) moveTaskToBack(true); }
    });
  }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  private class Bridge {
    /** Comparte o guarda una imagen que llega en base64. */
    @JavascriptInterface public void share(String base64, String name) throws IOException {
      File dir = new File(getCacheDir(), "share");
      dir.mkdirs();
      File f = new File(dir, new File(name).getName());
      FileOutputStream o = new FileOutputStream(f);
      try { o.write(Base64.decode(base64, Base64.DEFAULT)); } finally { o.close(); }
      Uri u = Uri.parse("content://run.correcciones.app.share/" + Uri.encode(f.getName()));
      Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      i.setClipData(ClipData.newRawUri("", u));
      startActivity(Intent.createChooser(i, "Guardar o compartir").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }
    @JavascriptInterface public void copy(final String t) {
      runOnUiThread(new Runnable() { @Override public void run() {
        ((ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Correcciones Run", t));
      } });
    }
  }
}
