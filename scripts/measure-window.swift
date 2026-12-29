// Starts the app and says after how many milliseconds its window is there, and after how many the list of threads in
// it is drawn. Used by measure-running.ts. The app stays open until this program's input ends.
//   measure-window APP_PROGRAM [PICTURE.png]     the picture is of the full window, to look at what was measured
//
// It takes pictures of that one window as fast as it can. The first one whose left part looks like it does at the end
// has the list. A picture counts from when it is finished, so the result is rather some milliseconds too long than too
// short. Needs the permission to record the screen, for the terminal that runs it.
import AppKit

func fail(_ why: String) -> Never { FileHandle.standardError.write((why + "\n").data(using: .utf8)!); exit(1) }
let args = CommandLine.arguments
guard args.count > 1 else { fail("Which program?") }
guard CGPreflightScreenCaptureAccess() else { fail("The terminal may not record the screen: System Settings, Privacy & Security, Screen & System Audio Recording") }

// Newer SDKs hide this function, but only it takes a picture of one window right away.
typealias Take = @convention(c) (CGRect, UInt32, UInt32, UInt32) -> Unmanaged<CGImage>?
guard let found = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "CGWindowListCreateImage") else { fail("This macOS can't take a picture of a window that way") }
let take = unsafeBitCast(found, to: Take.self)
func picture(_ window: UInt32) -> CGImage? { take(.null, 8, window, 1)?.takeRetainedValue() }

let app = Process()
app.executableURL = URL(fileURLWithPath: args[1])
app.standardOutput = FileHandle.nullDevice
app.standardError = FileHandle.nullDevice
app.standardInput = FileHandle.nullDevice
let from = DispatchTime.now().uptimeNanoseconds
func ms() -> Double { Double(DispatchTime.now().uptimeNanoseconds - from) / 1e6 }
do { try app.run() } catch { fail("\(error)") }
func stop(_ why: String) -> Never { app.terminate(); fail(why) }

func windowOfApp() -> UInt32? {
    let all = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []
    for w in all where w[kCGWindowOwnerPID as String] as? Int32 == app.processIdentifier && w[kCGWindowLayer as String] as? Int == 0 {
        if let b = w[kCGWindowBounds as String] as? [String: Double], (b["Width"] ?? 0) > 400 { return w[kCGWindowNumber as String] as? UInt32 }
    }
    return nil
}
var window: UInt32?
while window == nil {
    if ms() > 20_000 { stop("No window after 20 seconds") }
    window = windowOfApp()
    if window == nil { usleep(1000) }
}
let there = ms()

// The left fifth of the window, small and grey: the list of threads.
let (w, h) = (160, 500)
func list(_ image: CGImage) -> [UInt8] {
    var grey = [UInt8](repeating: 0, count: w * h)
    grey.withUnsafeMutableBytes { bytes in
        let c = CGContext(data: bytes.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0)!
        c.interpolationQuality = .low
        c.draw(image, in: CGRect(x: 0, y: 0, width: w * 5, height: h))
    }
    return grey
}
var seen: [(at: Double, list: [UInt8])] = []
var last: CGImage?
while ms() < there + 1200 {
    guard let image = picture(window!) else { continue }
    let at = ms()
    seen.append((at, list(image)))
    last = image
}
guard let end = seen.last?.list, let last else { stop("No picture of the window") }
let light = end.map(Int.init).reduce(0, +) / end.count
guard end.contains(where: { abs(Int($0) - light) > 60 }) else { stop("The window stayed empty") }
func isDone(_ x: [UInt8]) -> Bool { zip(x, end).lazy.filter { abs(Int($0) - Int($1)) > 24 }.count < w * h / 500 }
let full = seen.first { isDone($0.list) }!.at
if args.count > 2 { try NSBitmapImageRep(cgImage: last).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: args[2])) }
print("{\"pid\": \(app.processIdentifier), \"window\": \(there), \"full\": \(full), \"pictures\": \(seen.count)}")
fflush(stdout)
_ = FileHandle.standardInput.readDataToEndOfFile()
app.terminate()
app.waitUntilExit()
