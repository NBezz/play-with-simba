
// Only appended to the bridge wrapper in the CI simulator build, after the ordinary build.
// The frame is the visible game web view, not a capture of the host or of the iOS status bar.
#if targetEnvironment(simulator) && SIMBA_SMOKE
import WebKit
import UIKit

@MainActor
private enum SimbaFrame {
    static func watch(_ controller: UIViewController) {
        guard Bundle.main.url(forResource: "smoke", withExtension: "js", subdirectory: "public") != nil,
              let path = UserDefaults.standard.string(forKey: "CapacitorStorage.smoke-ack-file"),
              path.range(of: #"/tmp/smoke-ack-[0-9a-f]{16}\.txt$"#, options: .regularExpression) != nil
        else { return }
        let ack = URL(fileURLWithPath: path)
        let run = String(ack.deletingPathExtension().lastPathComponent.suffix(16))
        poll(controller, ack, run)
    }
    private static func game(in view: UIView) -> WKWebView? {
        if let web = view as? WKWebView, web.window != nil, !web.bounds.isEmpty,
           web.url?.lastPathComponent.hasSuffix("play-with-simba.html") == true { return web }
        for subview in view.subviews {
            if let web = game(in: subview) { return web }
        }
        return nil
    }
    private static func active(_ step: String, _ run: String) -> Bool {
        let lines = (UserDefaults.standard.string(forKey: "CapacitorStorage.smoke-log") ?? "")
            .components(separatedBy: " ;; ")
        return lines.contains { $0.hasPrefix("SIMBA-SMOKE IOS-RUN " + run + " @") }
            && lines.last?.hasPrefix("SIMBA-SMOKE SHOT " + step + " @") == true
    }
    private static func poll(_ controller: UIViewController, _ ack: URL, _ run: String) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.20) { [weak controller] in
            guard let controller = controller, FileManager.default.fileExists(atPath: ack.path) else { return }
            let request = ack.appendingPathExtension("request")
            guard let ticket = try? String(contentsOf: request, encoding: .utf8),
                  ticket.range(of: #"^[0-9a-f]{16} [1-8] [a-z]+$"#, options: .regularExpression) != nil,
                  active(String(ticket.dropFirst(17)), run),
                  let root = controller.viewIfLoaded, let web = game(in: root) else {
                poll(controller, ack, run)
                return
            }
            let cfg = WKSnapshotConfiguration()
            cfg.rect = web.bounds
            cfg.afterScreenUpdates = true
            web.takeSnapshot(with: cfg) { [weak controller] picture, error in
                guard let controller = controller else { return }
                defer { poll(controller, ack, run) }
                guard (try? String(contentsOf: request, encoding: .utf8)) == ticket,
                      active(String(ticket.dropFirst(17)), run),
                      let png = picture?.pngData() else { return }
                try? FileManager.default.removeItem(at: request)
                let result = ack.appendingPathExtension(String(ticket.prefix(16)) + ".png")
                try? png.write(to: result, options: .atomic)
            }
        }
    }
}
#endif
