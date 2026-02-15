package com.sipserver;

import org.pjsip.pjsua2.Call;
import org.pjsip.pjsua2.CallInfo;
import org.pjsip.pjsua2.CallOpParam;
import org.pjsip.pjsua2.OnCallMediaStateParam;
import org.pjsip.pjsua2.OnCallStateParam;
import org.pjsip.pjsua2.pjsip_inv_state;

/**
 * PJSUA2 Call implementation: state and media handling.
 */
public class ServerCall extends Call {

    public ServerCall(ServerAccount account, int callId) {
        super(account, callId);
    }

    @Override
    public void onCallState(OnCallStateParam prm) {
        try {
            CallInfo ci = getInfo();
            if (ci.getState() == pjsip_inv_state.PJSIP_INV_STATE_DISCONNECTED) {
                delete();
            }
        } catch (Exception e) {
            System.err.println("onCallState: " + e.getMessage());
        }
    }

    @Override
    public void onCallMediaState(OnCallMediaStateParam prm) {
        // Optional: connect media (audio) here if needed
    }
}
