import Capacitor
import Foundation
import UIKit

/// Only the version and build number accompany a voluntary score submission.
@objc(GameInfo)
public class GameInfo: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    public let identifier = "GameInfo"
    public let jsName = "GameInfo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "exportSave", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepare", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise)
    ]

    // Keep game files private and excluded from device backup.
    @objc func prepare(_ call: CAPPluginCall) {
        do {
            let manager = FileManager.default
            let library = try manager.url(for: .libraryDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            var directory = library.appendingPathComponent("PrivateGames", isDirectory: true)
            try manager.createDirectory(at: directory, withIntermediateDirectories: true)
            var flags = URLResourceValues()
            flags.isExcludedFromBackup = true
            try directory.setResourceValues(flags)
            call.resolve()
        } catch {
            call.reject("Private saves unavailable")
        }
    }

    private var exportCall: CAPPluginCall?
    private var exportDirectory: URL?

    @objc func exportSave(_ call: CAPPluginCall) {
        guard let name = call.getString("name"),
              name.range(of: #"^slow-matter-g[0-9]+-[0-9]+\.json$"#, options: .regularExpression) != nil,
              let data = call.getString("data") else {
            call.reject("Invalid export")
            return
        }
        DispatchQueue.main.async {
            guard self.exportCall == nil, let presenter = self.bridge?.viewController,
                  presenter.presentedViewController == nil else {
                call.reject("Cannot present picker")
                return
            }
            let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
            let file = directory.appendingPathComponent(name)
            do {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: false)
                try data.write(to: file, atomically: true, encoding: .utf8)
                self.exportCall = call
                self.exportDirectory = directory
                let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
                picker.delegate = self
                presenter.present(picker, animated: true)
            } catch {
                try? FileManager.default.removeItem(at: directory)
                call.reject("Cannot write export")
            }
        }
    }

    private func finishExport(_ saved: Bool) {
        if let directory = exportDirectory { try? FileManager.default.removeItem(at: directory) }
        exportDirectory = nil
        exportCall?.resolve(["saved": saved])
        exportCall = nil
    }

    public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finishExport(!urls.isEmpty)
    }

    public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        finishExport(false)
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
