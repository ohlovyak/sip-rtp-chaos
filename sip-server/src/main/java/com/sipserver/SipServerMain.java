package com.sipserver;

import org.pjsip.pjsua2.Endpoint;
import org.pjsip.pjsua2.EpConfig;
import org.pjsip.pjsua2.TransportConfig;
import org.pjsip.pjsua2.pjsip_transport_type_e;

/**
 * SIP server entry point using PJSUA2.
 * Registers with a SIP registrar (e.g. Asterisk/FreeSWITCH) and handles incoming/outgoing calls.
 *
 * Requires PJSUA2 JAR + native library built from pjproject. See README.
 */
public final class SipServerMain {

    private static final int SIP_PORT = 5060;
    private static final String DEFAULT_REGISTRAR = "sip:asterisk.local";
    private static final String DEFAULT_ID_URI = "sip:server@asterisk.local";
    private static final String DEFAULT_USER = "server";
    private static final String DEFAULT_PASS = "secret";

    public static void main(String[] args) {
        String registrarUri = System.getProperty("sip.registrar", DEFAULT_REGISTRAR);
        String idUri = System.getProperty("sip.idUri", DEFAULT_ID_URI);
        String user = System.getProperty("sip.user", DEFAULT_USER);
        String pass = System.getProperty("sip.password", DEFAULT_PASS);

        try {
            loadPjSua2();
        } catch (UnsatisfiedLinkError e) {
            System.err.println("Failed to load PJSUA2 native library. Set -Djava.library.path to the directory containing libpjsua2.so / pjsua2.jnilib / pjsua2.dll");
            e.printStackTrace();
            System.exit(1);
        }

        Endpoint ep = new Endpoint();
        try {
            ep.libCreate();
            EpConfig epConfig = new EpConfig();
            ep.libInit(epConfig);

            TransportConfig transportConfig = new TransportConfig();
            transportConfig.setPort(SIP_PORT);
            ep.transportCreate(pjsip_transport_type_e.PJSIP_TRANSPORT_UDP, transportConfig);

            ep.libStart();

            ServerAccount acc = new ServerAccount();
            acc.createAndRegister(idUri, registrarUri, user, pass);

            System.out.println("SIP server running. Registered as " + idUri + ". Press Enter to exit.");
            if (System.console() != null) {
                System.console().readLine();
            } else {
                Thread.currentThread().join();
            }

            acc.doShutdown();
            ep.libDestroy();
        } catch (Exception e) {
            e.printStackTrace();
            System.exit(1);
        }
    }

    private static void loadPjSua2() {
        System.loadLibrary("pjsua2");
    }
}
