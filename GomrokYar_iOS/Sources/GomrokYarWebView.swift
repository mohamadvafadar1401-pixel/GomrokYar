import SwiftUI
import WebKit
import UniformTypeIdentifiers

struct GomrokYarWebView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let controller = WKUserContentController()
        controller.add(context.coordinator, name: "gomrokSave")
        let bridge = """
        (function() {
          if (window.AndroidBridge) return;
          window.AndroidBridge = {
            saveFile: function(name, mime, base64) {
              window.webkit.messageHandlers.gomrokSave.postMessage({name:name, mime:mime, base64:base64});
            },
            saveReport: function(name, base64) {
              window.webkit.messageHandlers.gomrokSave.postMessage({name:name, mime:'text/html;charset=utf-8', base64:base64});
            }
          };
        })();
        """
        controller.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        configuration.websiteDataStore = .default()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = true

        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.94, green: 0.96, blue: 0.95, alpha: 1)

        if let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Resources") {
            view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        } else if let page = Bundle.main.url(forResource: "index", withExtension: "html") {
            view.loadFileURL(page, allowingReadAccessTo: Bundle.main.resourceURL ?? page.deletingLastPathComponent())
        }
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
        private weak var webView: WKWebView?

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.name == "gomrokSave",
                  let payload = message.body as? [String: Any],
                  let name = payload["name"] as? String,
                  let base64 = payload["base64"] as? String,
                  let data = Data(base64Encoded: base64) else { return }
            let mime = payload["mime"] as? String ?? "application/octet-stream"
            let safeName = URL(fileURLWithPath: name).lastPathComponent
            let url = FileManager.default.temporaryDirectory.appendingPathComponent(safeName)
            do {
                try data.write(to: url, options: .atomic)
                DispatchQueue.main.async { self.presentExport(for: url, mime: mime) }
            } catch {
                DispatchQueue.main.async { self.showError(error.localizedDescription) }
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            self.webView = webView
        }

        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if navigationAction.targetFrame == nil {
                webView.load(navigationAction.request)
            }
            return nil
        }

        private func presentExport(for url: URL, mime: String) {
            guard let presenter = UIApplication.shared.activePresenter else { return }
            let picker = UIDocumentPickerViewController(forExporting: [url], asCopy: true)
            picker.modalPresentationStyle = .formSheet
            presenter.present(picker, animated: true)
        }

        private func showError(_ message: String) {
            guard let presenter = UIApplication.shared.activePresenter else { return }
            let alert = UIAlertController(title: "گمرکیار", message: "ذخیره فایل انجام نشد: \(message)", preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "باشه", style: .default))
            presenter.present(alert, animated: true)
        }
    }
}

private extension UIApplication {
    var activePresenter: UIViewController? {
        let scenes = connectedScenes.compactMap { $0 as? UIWindowScene }
        let root = scenes.flatMap { $0.windows }.first(where: \.isKeyWindow)?.rootViewController
        var top = root
        while let presented = top?.presentedViewController { top = presented }
        return top
    }
}
