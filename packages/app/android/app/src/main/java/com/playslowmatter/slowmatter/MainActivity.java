package com.playslowmatter.slowmatter;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle state) {
        registerPlugin(SaveExportPlugin.class);
        super.onCreate(state);
    }
}
