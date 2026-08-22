import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

struct RGBA: Equatable {
    var r: UInt8
    var g: UInt8
    var b: UInt8
    var a: UInt8
}

struct Raster {
    let width: Int
    let height: Int
    var pixels: [RGBA]

    subscript(_ x: Int, _ y: Int) -> RGBA {
        get { pixels[y * width + x] }
        set { pixels[y * width + x] = newValue }
    }
}

struct Job {
    let source: String
    let columns: Int
    let rows: Int
    let column: Int
    let row: Int
    let output: String
    let targetX: Int
    let targetY: Int
    let targetWidth: Int
    let targetHeight: Int
    let palette: [RGBA]
}

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let clear = RGBA(r: 0, g: 0, b: 0, a: 0)

let ink = RGBA(r: 0x20, g: 0x23, b: 0x3B, a: 255)
let inkSoft = RGBA(r: 0x4A, g: 0x52, b: 0x6D, a: 255)
let paper = RGBA(r: 0xFF, g: 0xF6, b: 0xD5, a: 255)
let cream = RGBA(r: 0xF4, g: 0xDF, b: 0xB3, a: 255)
let navy = RGBA(r: 0x2F, g: 0x4C, b: 0x8A, a: 255)
let sky = RGBA(r: 0x6E, g: 0xB6, b: 0xE9, a: 255)
let teal = RGBA(r: 0x42, g: 0xA9, b: 0x9C, a: 255)
let grass = RGBA(r: 0x70, g: 0xB4, b: 0x5A, a: 255)
let sun = RGBA(r: 0xFF, g: 0xC9, b: 0x5A, a: 255)
let orange = RGBA(r: 0xF2, g: 0x8B, b: 0x4B, a: 255)
let coral = RGBA(r: 0xE9, g: 0x61, b: 0x68, a: 255)
let plum = RGBA(r: 0x8D, g: 0x6A, b: 0xAE, a: 255)
let wood = RGBA(r: 0xB9, g: 0x6E, b: 0x46, a: 255)
let woodDark = RGBA(r: 0x75, g: 0x45, b: 0x34, a: 255)
let night = RGBA(r: 0x18, g: 0x24, b: 0x3D, a: 255)

// Character-only shades sampled from the approved style references. These keep
// the modular character warm and dimensional without changing the UI tokens.
let skinLight = RGBA(r: 0xFF, g: 0xDD, b: 0xA6, a: 255)
let skinMid = RGBA(r: 0xF5, g: 0xB0, b: 0x68, a: 255)
let skinShadow = RGBA(r: 0xD8, g: 0x79, b: 0x45, a: 255)
let navyLight = RGBA(r: 0x4C, g: 0x72, b: 0xB1, a: 255)
let navyShadow = RGBA(r: 0x25, g: 0x39, b: 0x6A, a: 255)
let creamShadow = RGBA(r: 0xD8, g: 0xC0, b: 0x8B, a: 255)
let woodLight = RGBA(r: 0xD0, g: 0x7B, b: 0x39, a: 255)
let eyeHighlight = RGBA(r: 0xFF, g: 0xFF, b: 0xFF, a: 255)

let bodyPalette = [ink, night, inkSoft, paper, cream, creamShadow, navy, navyLight, navyShadow, skinLight, skinMid, skinShadow]
let featurePalette = [ink, night, paper, cream, orange, coral, wood, woodDark]
let hairPalette = [ink, night, woodLight, wood, woodDark, orange]
let jerseyPalette = [ink, night, inkSoft, paper, cream, creamShadow, navy, navyLight, navyShadow]
let capPalette = [ink, night, paper, cream, navy, navyLight, navyShadow, coral, orange]
let glovePalette = [ink, night, woodLight, wood, woodDark, orange]
let ballPalette = [ink, night, paper, cream, coral, orange]

let jobs: [Job] = [
    Job(source: "src/assets/pixel/pet/source/refined/body-atlas-transparent-v2.png", columns: 2, rows: 1, column: 0, row: 0, output: "src/assets/pixel/pet/body/preset-rookie.png", targetX: 12, targetY: 4, targetWidth: 40, targetHeight: 53, palette: bodyPalette),
    Job(source: "src/assets/pixel/pet/source/refined/body-atlas-transparent-v2.png", columns: 2, rows: 1, column: 1, row: 0, output: "src/assets/pixel/pet/body/preset-veteran.png", targetX: 11, targetY: 4, targetWidth: 42, targetHeight: 53, palette: bodyPalette),

    Job(source: "src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png", columns: 3, rows: 3, column: 0, row: 0, output: "src/assets/pixel/pet/face/cheerful.png", targetX: 22, targetY: 17, targetWidth: 20, targetHeight: 10, palette: featurePalette),
    Job(source: "src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png", columns: 3, rows: 3, column: 1, row: 0, output: "src/assets/pixel/pet/face/calm.png", targetX: 22, targetY: 17, targetWidth: 20, targetHeight: 10, palette: featurePalette),
    Job(source: "src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png", columns: 3, rows: 3, column: 0, row: 1, output: "src/assets/pixel/pet/eyes/round.png", targetX: 24, targetY: 20, targetWidth: 16, targetHeight: 9, palette: featurePalette),
    Job(source: "src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png", columns: 3, rows: 3, column: 2, row: 1, output: "src/assets/pixel/pet/eyes/keen.png", targetX: 24, targetY: 19, targetWidth: 16, targetHeight: 10, palette: featurePalette),
    Job(source: "src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png", columns: 3, rows: 3, column: 0, row: 2, output: "src/assets/pixel/pet/lips/smile.png", targetX: 29, targetY: 29, targetWidth: 6, targetHeight: 4, palette: featurePalette),
    Job(source: "src/assets/pixel/pet/source/refined/features-atlas-transparent-v2.png", columns: 3, rows: 3, column: 2, row: 2, output: "src/assets/pixel/pet/lips/neutral.png", targetX: 30, targetY: 30, targetWidth: 4, targetHeight: 1, palette: featurePalette),

    Job(source: "src/assets/pixel/pet/source/refined/hair-atlas-transparent-v3.png", columns: 3, rows: 1, column: 0, row: 0, output: "src/assets/pixel/pet/hair/short-side-part.png", targetX: 14, targetY: 6, targetWidth: 36, targetHeight: 23, palette: hairPalette),
    Job(source: "src/assets/pixel/pet/source/refined/hair-atlas-transparent-v3.png", columns: 3, rows: 1, column: 1, row: 0, output: "src/assets/pixel/pet/hair/curly-crop.png", targetX: 13, targetY: 6, targetWidth: 38, targetHeight: 24, palette: hairPalette),
    Job(source: "src/assets/pixel/pet/source/refined/hair-atlas-transparent-v3.png", columns: 3, rows: 1, column: 2, row: 0, output: "src/assets/pixel/pet/hair/ponytail.png", targetX: 11, targetY: 6, targetWidth: 44, targetHeight: 28, palette: hairPalette),

    Job(source: "src/assets/pixel/pet/source/refined/costume-atlas-transparent-v2.png", columns: 5, rows: 1, column: 0, row: 0, output: "src/assets/pixel/pet/costume/jersey-home.png", targetX: 13, targetY: 33, targetWidth: 38, targetHeight: 24, palette: jerseyPalette),
    Job(source: "src/assets/pixel/pet/source/refined/costume-atlas-transparent-v2.png", columns: 5, rows: 1, column: 1, row: 0, output: "src/assets/pixel/pet/costume/jersey-away.png", targetX: 13, targetY: 33, targetWidth: 38, targetHeight: 24, palette: jerseyPalette),
    Job(source: "src/assets/pixel/pet/source/refined/costume-atlas-transparent-v2.png", columns: 5, rows: 1, column: 2, row: 0, output: "src/assets/pixel/pet/costume/cap-navy.png", targetX: 15, targetY: 2, targetWidth: 34, targetHeight: 16, palette: capPalette),
    Job(source: "src/assets/pixel/pet/source/refined/costume-atlas-transparent-v2.png", columns: 5, rows: 1, column: 3, row: 0, output: "src/assets/pixel/pet/costume/handheld-glove.png", targetX: 40, targetY: 34, targetWidth: 16, targetHeight: 17, palette: glovePalette),
    Job(source: "src/assets/pixel/pet/source/refined/costume-atlas-transparent-v2.png", columns: 5, rows: 1, column: 4, row: 0, output: "src/assets/pixel/pet/costume/handheld-ball.png", targetX: 44, targetY: 40, targetWidth: 8, targetHeight: 8, palette: ballPalette),
]

func load(_ path: String) throws -> Raster {
    let url = root.appendingPathComponent(path) as CFURL
    guard let source = CGImageSourceCreateWithURL(url, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        throw NSError(domain: "refined-layers", code: 1, userInfo: [NSLocalizedDescriptionKey: "Cannot load \(path)"])
    }
    var bytes = [UInt8](repeating: 0, count: image.width * image.height * 4)
    guard let context = CGContext(data: &bytes, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: image.width * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue) else {
        throw NSError(domain: "refined-layers", code: 2)
    }
    context.interpolationQuality = .none
    context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    var pixels: [RGBA] = []
    pixels.reserveCapacity(image.width * image.height)
    for index in stride(from: 0, to: bytes.count, by: 4) {
        let alpha = bytes[index + 3]
        if alpha == 0 { pixels.append(clear); continue }
        let scale = 255.0 / Double(alpha)
        pixels.append(RGBA(r: UInt8(min(255, Int((Double(bytes[index]) * scale).rounded()))), g: UInt8(min(255, Int((Double(bytes[index + 1]) * scale).rounded()))), b: UInt8(min(255, Int((Double(bytes[index + 2]) * scale).rounded()))), a: alpha))
    }
    return Raster(width: image.width, height: image.height, pixels: pixels)
}

func save(_ raster: Raster, _ path: String) throws {
    var bytes: [UInt8] = []
    bytes.reserveCapacity(raster.width * raster.height * 4)
    for pixel in raster.pixels { bytes += [pixel.r, pixel.g, pixel.b, pixel.a] }
    guard let provider = CGDataProvider(data: Data(bytes) as CFData),
          let image = CGImage(width: raster.width, height: raster.height, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: raster.width * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue | CGBitmapInfo.byteOrder32Big.rawValue), provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent) else { throw NSError(domain: "refined-layers", code: 3) }
    let output = root.appendingPathComponent(path)
    try FileManager.default.createDirectory(at: output.deletingLastPathComponent(), withIntermediateDirectories: true)
    guard let destination = CGImageDestinationCreateWithURL(output as CFURL, UTType.png.identifier as CFString, 1, nil) else { throw NSError(domain: "refined-layers", code: 4) }
    CGImageDestinationAddImage(destination, image, nil)
    guard CGImageDestinationFinalize(destination) else { throw NSError(domain: "refined-layers", code: 5) }
}

func nearest(_ pixel: RGBA, palette: [RGBA]) -> RGBA {
    palette.min { left, right in
        let ld = pow(Double(Int(pixel.r) - Int(left.r)), 2) + pow(Double(Int(pixel.g) - Int(left.g)), 2) + pow(Double(Int(pixel.b) - Int(left.b)), 2)
        let rd = pow(Double(Int(pixel.r) - Int(right.r)), 2) + pow(Double(Int(pixel.g) - Int(right.g)), 2) + pow(Double(Int(pixel.b) - Int(right.b)), 2)
        return ld < rd
    }!
}

func visibleBounds(_ source: Raster, x0: Int, y0: Int, x1: Int, y1: Int) throws -> (Int, Int, Int, Int) {
    var minX = x1, minY = y1, maxX = x0, maxY = y0
    for y in y0..<y1 { for x in x0..<x1 where source[x, y].a >= 96 {
        minX = min(minX, x); minY = min(minY, y); maxX = max(maxX, x); maxY = max(maxY, y)
    }}
    guard minX <= maxX, minY <= maxY else { throw NSError(domain: "refined-layers", code: 6) }
    return (minX, minY, maxX, maxY)
}

func paint(_ raster: inout Raster, _ x: Int, _ y: Int, _ color: RGBA) {
    guard x >= 0, x < raster.width, y >= 0, y < raster.height else { return }
    raster[x, y] = color
}

func fill(_ raster: inout Raster, x: ClosedRange<Int>, y: ClosedRange<Int>, color: RGBA) {
    for py in y { for px in x { paint(&raster, px, py, color) } }
}

for job in jobs {
    let source = try load(job.source)
    let x0 = source.width * job.column / job.columns
    let x1 = source.width * (job.column + 1) / job.columns
    let y0 = source.height * job.row / job.rows
    let y1 = source.height * (job.row + 1) / job.rows
    let (minX, minY, maxX, maxY) = try visibleBounds(source, x0: x0, y0: y0, x1: x1, y1: y1)
    let cropWidth = maxX - minX + 1
    let cropHeight = maxY - minY + 1
    var output = Raster(width: 64, height: 64, pixels: [RGBA](repeating: clear, count: 4096))
    for dy in 0..<job.targetHeight { for dx in 0..<job.targetWidth {
        let sx = minX + min(cropWidth - 1, dx * cropWidth / job.targetWidth)
        let sy = minY + min(cropHeight - 1, dy * cropHeight / job.targetHeight)
        let sourcePixel = source[sx, sy]
        if sourcePixel.a >= 96 {
            var mapped = nearest(sourcePixel, palette: job.palette)
            mapped.a = 255
            output[job.targetX + dx, job.targetY + dy] = mapped
        }
    }}
    if job.output.contains("/body/preset-") {
        for index in output.pixels.indices where output.pixels[index].a == 255 {
            if output.pixels[index] == paper || output.pixels[index] == cream {
                output.pixels[index] = skinLight
            } else if output.pixels[index] == creamShadow {
                output.pixels[index] = skinMid
            }
        }
    }
    if job.output.contains("/hair/") {
        // The approved reference keeps the central facial grid unobstructed.
        for y in 19...30 { for x in 21...42 { output[x, y] = clear } }
    }
    if job.output.hasSuffix("face/cheerful.png") || job.output.hasSuffix("face/calm.png") {
        output = Raster(width: 64, height: 64, pixels: [RGBA](repeating: clear, count: 4096))
        if job.output.hasSuffix("cheerful.png") {
            for point in [(25,18),(26,17),(27,17),(28,18),(35,18),(36,17),(37,17),(38,18)] { paint(&output, point.0, point.1, ink) }
        } else {
            fill(&output, x: 25...28, y: 18...18, color: ink)
            fill(&output, x: 36...39, y: 18...18, color: ink)
        }
        if job.output.hasSuffix("cheerful.png") {
            fill(&output, x: 21...22, y: 25...26, color: coral)
            fill(&output, x: 41...42, y: 25...26, color: coral)
            paint(&output, 22, 25, orange); paint(&output, 41, 25, orange)
        } else {
            paint(&output, 22, 26, orange); paint(&output, 41, 26, orange)
        }
    }
    if job.output.hasSuffix("eyes/round.png") || job.output.hasSuffix("eyes/keen.png") {
        output = Raster(width: 64, height: 64, pixels: [RGBA](repeating: clear, count: 4096))
        for originX in [24, 36] {
            fill(&output, x: (originX + 1)...(originX + 3), y: 21...21, color: ink)
            fill(&output, x: originX...(originX + 4), y: 22...26, color: ink)
            fill(&output, x: (originX + 1)...(originX + 3), y: 27...27, color: ink)
            fill(&output, x: (originX + 1)...(originX + 3), y: 23...26, color: night)
            fill(&output, x: (originX + 1)...(originX + 2), y: 22...23, color: eyeHighlight)
        }
        if job.output.hasSuffix("keen.png") {
            paint(&output, 23, 20, ink); paint(&output, 24, 20, ink)
            paint(&output, 40, 20, ink); paint(&output, 41, 20, ink)
        }
    }
    if job.output.hasSuffix("lips/smile.png") || job.output.hasSuffix("lips/neutral.png") {
        output = Raster(width: 64, height: 64, pixels: [RGBA](repeating: clear, count: 4096))
        if job.output.hasSuffix("smile.png") {
            for point in [(30,29),(34,29),(31,30),(33,30),(32,31)] { paint(&output, point.0, point.1, ink) }
            paint(&output, 32, 30, coral)
        } else {
            fill(&output, x: 30...33, y: 30...30, color: ink)
        }
    }
    if job.output.hasSuffix("costume/cap-navy.png") {
        // Reassert the bold centered emblem after nearest-neighbor reduction.
        for y in 6...14 { for x in 27...36 where [ink, night, navy, navyShadow].contains(output[x, y]) { output[x, y] = paper } }
        fill(&output, x: 30...30, y: 7...13, color: navy)
        for point in [(34,7),(33,8),(32,9),(31,10),(32,11),(33,12),(34,13)] { paint(&output, point.0, point.1, navy) }
    }
    try save(output, job.output)
    print("wrote \(job.output) from \(minX),\(minY)-\(maxX),\(maxY)")
}

func recolor(_ body: Raster, theme: String) -> Raster {
    var result = body
    for index in result.pixels.indices where result.pixels[index].a == 255 {
        let pixel = result.pixels[index]
        if [navy, navyLight, navyShadow].contains(pixel) {
            if theme == "sunset" { result.pixels[index] = pixel == navyLight ? orange : (pixel == navy ? coral : woodDark) }
            else if theme == "field" { result.pixels[index] = pixel == navyLight ? grass : (pixel == navy ? teal : ink) }
        }
    }
    let accent = theme == "sunset" ? coral : (theme == "field" ? teal : sky)
    for point in [(12,43),(12,44),(51,43),(51,44)] { paint(&result, point.0, point.1, accent) }
    return result
}

for preset in ["rookie", "veteran"] {
    let body = try load("src/assets/pixel/pet/body/preset-\(preset).png")
    for theme in ["sunset", "sky", "field"] {
        try save(recolor(body, theme: theme), "src/assets/pixel/pet/body/derived/\(preset)-\(theme).png")
    }
}

func over(_ lower: Raster, _ upper: Raster) -> Raster {
    var result = lower
    for index in result.pixels.indices where upper.pixels[index].a == 255 { result.pixels[index] = upper.pixels[index] }
    return result
}

func checker() -> Raster {
    var raster = Raster(width: 64, height: 64, pixels: [RGBA](repeating: paper, count: 4096))
    for y in 0..<64 { for x in 0..<64 { raster[x, y] = ((x / 4 + y / 4) % 2 == 0) ? paper : cream } }
    return raster
}

func sheet(_ rasters: [Raster], columns: Int, scale: Int, checkerBackground: Bool) -> Raster {
    let rows = Int(ceil(Double(rasters.count) / Double(columns)))
    var result = Raster(width: columns * 64 * scale, height: rows * 64 * scale, pixels: [RGBA](repeating: paper, count: columns * 64 * scale * rows * 64 * scale))
    for (index, raster) in rasters.enumerated() {
        let background = checkerBackground ? checker() : Raster(width: 64, height: 64, pixels: [RGBA](repeating: paper, count: 4096))
        let merged = over(background, raster)
        let ox = (index % columns) * 64 * scale
        let oy = (index / columns) * 64 * scale
        for y in 0..<64 { for x in 0..<64 { for sy in 0..<scale { for sx in 0..<scale {
            result[ox + x * scale + sx, oy + y * scale + sy] = merged[x, y]
        }}}}
    }
    return result
}

let runtimeLayers = try jobs.map { try load($0.output) }
try save(sheet(Array(runtimeLayers.dropFirst(8)), columns: 4, scale: 2, checkerBackground: true), "src/assets/pixel/pet/previews/style/style-layers-contact-sheet.png")
try save(sheet(runtimeLayers, columns: 4, scale: 2, checkerBackground: true), "src/assets/pixel/pet/previews/refined-all-layers-contact-sheet.png")

let combinations: [(String, String, String, String, String, String, String, String?)] = [
    ("rookie-sunset", "cheerful", "round", "smile", "short-side-part", "jersey-home", "cap-navy", "handheld-glove"),
    ("rookie-sky", "calm", "keen", "neutral", "curly-crop", "jersey-away", "cap-navy", "handheld-ball"),
    ("rookie-field", "cheerful", "round", "smile", "ponytail", "jersey-home", "cap-navy", nil),
    ("veteran-sunset", "calm", "round", "neutral", "short-side-part", "jersey-away", "cap-navy", "handheld-glove"),
    ("veteran-sky", "cheerful", "keen", "smile", "curly-crop", "jersey-home", "cap-navy", nil),
    ("veteran-field", "calm", "round", "smile", "ponytail", "jersey-away", "cap-navy", "handheld-ball"),
]

var composites: [Raster] = []
for combo in combinations {
    var composite = try load("src/assets/pixel/pet/body/derived/\(combo.0).png")
    for path in ["face/\(combo.1)", "eyes/\(combo.2)", "lips/\(combo.3)", "hair/\(combo.4)", "costume/\(combo.5)", "costume/\(combo.6)"] {
        composite = over(composite, try load("src/assets/pixel/pet/\(path).png"))
    }
    if let handheld = combo.7 { composite = over(composite, try load("src/assets/pixel/pet/costume/\(handheld).png")) }
    composites.append(composite)
}
try save(sheet(composites, columns: 3, scale: 4, checkerBackground: true), "src/assets/pixel/pet/previews/refined-style-composites-4x.png")

for job in jobs {
    let raster = try load(job.output)
    let visible = raster.pixels.filter { $0.a == 255 }
    guard raster.width == 64, raster.height == 64, !visible.isEmpty, Set(raster.pixels.map(\.a)).isSubset(of: [0, 255]), [raster[0,0], raster[63,0], raster[0,63], raster[63,63]].allSatisfy({ $0.a == 0 }) else {
        throw NSError(domain: "refined-layers", code: 7, userInfo: [NSLocalizedDescriptionKey: "Validation failed: \(job.output)"])
    }
}
print("validated \(jobs.count) refined layers")
