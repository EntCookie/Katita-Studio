
self.addEventListener("push", (e) => {
    let d = {};

    if (e.data) {
        try {
            d = e.data.json();
        } catch {
            d = { cuerpo: e.data.text() };
        }
    }

    e.waitUntil(
        self.registration.showNotification(
            d.titulo || "Katitastudio",
            {
                body: d.cuerpo || "",

                icon: "/icon-192.png",
                badge: "/notification-icon.png",

                // Datos adicionales
                data: {
                    url: d.url || "/"
                }
            }
        )
    );
});


self.addEventListener("notificationclick", (e) => {
    e.notification.close();

    const url = e.notification.data?.url || "/";

    e.waitUntil(
        clients.matchAll({
            type: "window",
            includeUncontrolled: true
        }).then((ws) => {

            for (const w of ws) {
                if ("focus" in w) {

                    if ("navigate" in w && w.url !== url) {
                        w.navigate(url).catch(() => { });
                    }

                    return w.focus();
                }
            }

            return clients.openWindow(url);
        })
    );
});
