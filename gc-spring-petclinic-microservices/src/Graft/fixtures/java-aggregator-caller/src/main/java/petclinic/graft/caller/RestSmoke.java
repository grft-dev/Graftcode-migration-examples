package petclinic.graft.caller;

/** REST control smoke against RestControlHost /aggregate (blocking HTTP). */
public final class RestSmoke {

    public static void main(String[] args) throws Exception {
        String base = System.getenv().getOrDefault("REST_BASE", "http://127.0.0.1:7070");
        int ownerId = args.length > 0 ? Integer.parseInt(args[0]) : 1;
        BlockingHttp.ParsedBase b = BlockingHttp.parseBase(base);
        String body = BlockingHttp.get(b.host(), b.port(), "/aggregate/owners/" + ownerId);
        if (body == null || body.isBlank()) {
            throw new IllegalStateException("empty body");
        }
        System.out.println("REST_SMOKE_OK bodyLen=" + body.length());
        System.out.println(body);
        System.exit(0);
    }
}
