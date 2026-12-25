package com.playslowmatter.slowmatter;

import android.app.Activity;
import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "GameInfo")
public class SaveExportPlugin extends Plugin {
    @PluginMethod
    public void exportSave(PluginCall call) {
        String name = call.getString("name");
        if (name == null || !name.matches("slow-matter-g[0-9]+-[0-9]+\\.json") || call.getString("data") == null) {
            call.reject("Invalid export");
            return;
        }
        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json")
            .putExtra(Intent.EXTRA_TITLE, name);
        startActivityForResult(call, picker, "writeCopy");
    }

    @ActivityCallback
    private void writeCopy(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Intent intent = result.getData();
        JSObject response = new JSObject();
        if (result.getResultCode() != Activity.RESULT_OK) {
            response.put("saved", false);
            call.resolve(response);
            return;
        }
        if (intent == null || intent.getData() == null) {
            call.reject("Missing destination");
            return;
        }
        getBridge().execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(intent.getData(), "wt")) {
                if (out == null) throw new java.io.IOException();
                out.write(call.getString("data").getBytes(StandardCharsets.UTF_8));
            } catch (Exception error) {
                call.reject("Cannot write export", error);
                return;
            }
            response.put("saved", true);
            call.resolve(response);
        });
    }
}
