import UIKit
import WebKit
import Capacitor

/// Feedback from test builds (ARCHITECTURE.md section 15). Tells the game when the player takes a
/// screenshot, and pictures the game screen itself, so the game needs no access to Photos.
@objc(FeedbackPlugin)
public class FeedbackPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FeedbackPlugin"
    public let jsName = "Feedback"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "snapshot", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(screenshotTaken),
            name: UIApplication.userDidTakeScreenshotNotification,
            object: nil
        )
    }

    @objc func screenshotTaken() {
        notifyListeners("screenshot", data: [:])
    }

    /// Whether this is a test build (TestFlight or Xcode), and its version and build number.
    @objc func info(_ call: CAPPluginCall) {
        #if DEBUG
        let beta = true
        #else
        // A TestFlight install carries a sandbox receipt; an App Store install does not.
        let beta = Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"
        #endif
        let bundle = Bundle.main.infoDictionary ?? [:]
        call.resolve([
            "beta": beta,
            "version": bundle["CFBundleShortVersionString"] as? String ?? "",
            "build": bundle["CFBundleVersion"] as? String ?? "",
        ])
    }

    /// The game screen as it is now, as a PNG in base64.
    @objc func snapshot(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView else {
                call.reject("No game view")
                return
            }
            webView.takeSnapshot(with: nil) { image, error in
                guard let data = image?.pngData() else {
                    call.reject(error?.localizedDescription ?? "No picture")
                    return
                }
                call.resolve(["base64": data.base64EncodedString()])
            }
        }
    }
}

/// The game's view controller: Capacitor's, with the app's own plugins registered.
class GameViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(FeedbackPlugin())
    }
}
