package petclinic.graft.caller;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/**
 * Minimal blocking HTTP/1.1 GET for fair localhost benches.
 * On this VM, java.net.http.HttpClient / HttpURLConnection / Apache HC5
 * consistently add ~40–50 ms (NIO selector/timer artifact) while curl and
 * blocking sockets stay sub-millisecond — disclose both in SPEED.md.
 */
public final class BlockingHttp {

    private BlockingHttp() {}

    public static String get(String host, int port, String path) throws Exception {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(host, port), 2000);
            s.setTcpNoDelay(true);
            s.setSoTimeout(10_000);
            OutputStream out = s.getOutputStream();
            String req = "GET " + path + " HTTP/1.1\r\nHost: " + host + "\r\nConnection: close\r\n\r\n";
            out.write(req.getBytes(StandardCharsets.US_ASCII));
            out.flush();
            InputStream in = s.getInputStream();
            ByteArrayOutputStream buf = new ByteArrayOutputStream();
            in.transferTo(buf);
            String raw = buf.toString(StandardCharsets.UTF_8);
            int idx = raw.indexOf("\r\n\r\n");
            if (idx < 0) {
                throw new IllegalStateException("no HTTP header terminator");
            }
            String headers = raw.substring(0, idx);
            if (!headers.contains(" 200 ") && !headers.startsWith("HTTP/1.1 200") && !headers.startsWith("HTTP/1.0 200")) {
                throw new IllegalStateException("non-200 response: " + headers.lines().findFirst().orElse(""));
            }
            return raw.substring(idx + 4);
        }
    }

    public static ParsedBase parseBase(String base) {
        // http://127.0.0.1:7070
        String stripped = base.replace("http://", "").replace("https://", "");
        String host = stripped;
        int port = 80;
        int colon = stripped.lastIndexOf(':');
        if (colon > 0) {
            host = stripped.substring(0, colon);
            String portPart = stripped.substring(colon + 1);
            int slash = portPart.indexOf('/');
            if (slash >= 0) {
                portPart = portPart.substring(0, slash);
            }
            port = Integer.parseInt(portPart);
        }
        return new ParsedBase(host, port);
    }

    public record ParsedBase(String host, int port) {}
}
