package com.sipserver;

import org.pjsip.pjsua2.AccountConfig;
import org.pjsip.pjsua2.AccountRegConfig;
import org.pjsip.pjsua2.AuthCredInfo;
import org.pjsip.pjsua2.CallOpParam;
import org.pjsip.pjsua2.OnIncomingCallParam;
import org.pjsip.pjsua2.OnRegStateParam;
import org.pjsip.pjsua2.Account;
import org.pjsip.pjsua2.AccountSipConfig;
import org.pjsip.pjsua2.AuthCredInfoVector;
import org.pjsip.pjsua2.pjsip_status_code;

/**
 * PJSUA2 Account implementation: registration and incoming call handling.
 */
public class ServerAccount extends Account {

    @Override
    public void onRegState(OnRegStateParam prm) {
        try {
            var ai = getInfo();
            System.out.println(ai.getRegIsActive() ? "Registered" : "Unregistered" + " code=" + prm.getCode());
        } catch (Exception e) {
            System.err.println("onRegState: " + e.getMessage());
        }
    }

    @Override
    public void onIncomingCall(OnIncomingCallParam prm) {
        ServerCall call = new ServerCall(this, prm.getCallId());
        try {
            CallOpParam op = new CallOpParam();
            op.setStatusCode(pjsip_status_code.PJSIP_SC_OK);
            call.answer(op);
            System.out.println("Incoming call answered.");
        } catch (Exception e) {
            System.err.println("Answer failed: " + e.getMessage());
            try {
                CallOpParam op = new CallOpParam();
                op.setStatusCode(pjsip_status_code.PJSIP_SC_DECLINE);
                call.hangup(op);
            } catch (Exception ex) {
                System.err.println("Hangup: " + ex.getMessage());
            }
            call.delete();
        }
    }

    public void createAndRegister(String idUri, String registrarUri, String authUser, String authPass) throws Exception {
        AccountConfig cfg = new AccountConfig();
        cfg.setIdUri(idUri);

        AccountRegConfig regCfg = cfg.getRegConfig();
        regCfg.setRegistrarUri(registrarUri);

        AccountSipConfig sipCfg = cfg.getSipConfig();
        AuthCredInfoVector creds = sipCfg.getAuthCreds();
        creds.add(new AuthCredInfo("Digest", "*", authUser, 0, authPass));

        create(cfg, true);
    }

    public void doShutdown() {
        // Endpoint.libDestroy() will clean up; no need to unregister explicitly unless desired.
    }
}
