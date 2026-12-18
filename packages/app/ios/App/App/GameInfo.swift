import Capacitor
import Foundation

/// Only the version and build number accompany a voluntary score submission.
@objc(GameInfo)
public class GameInfo: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GameInfo"
    public let jsName = "GameInfo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "prepare", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise)
    ]

    // Migrate only known filenames, on the same volume. A failed move can be retried on launch.
    @objc func prepare(_ call: CAPPluginCall) {
        do {
            let manager = FileManager.default
            let library = try manager.url(for: .libraryDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            var directory = library.appendingPathComponent("PrivateGames", isDirectory: true)
            try manager.createDirectory(at: directory, withIntermediateDirectories: true)
            var flags = URLResourceValues()
            flags.isExcludedFromBackup = true
            try directory.setResourceValues(flags)
            for name in try manager.contentsOfDirectory(atPath: library.path) {
                guard name.range(of: #"^save(-g[0-9]+)?(\.(bak|tmp))?\.json$"#, options: .regularExpression) != nil else { continue }
                try manager.moveItem(at: library.appendingPathComponent(name), to: directory.appendingPathComponent(name))
            }
            call.resolve()
        } catch {
            call.reject("Private saves unavailable")
        }
    }

    @objc func info(_ call: CAPPluginCall) {
        let bundle = Bundle.main.infoDictionary ?? [:]
        call.resolve([
            "version": bundle["CFBundleShortVersionString"] as? String ?? "",
            "build": bundle["CFBundleVersion"] as? String ?? "",
        ])
    }
}

class GameViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameInfo())
    }
}
