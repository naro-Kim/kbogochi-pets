import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

struct RGBA {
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
    let cell: Int
    let output: String
    let targetX: Int
    let targetY: Int
    let targetWidth: Int
    let targetHeight: Int
    let allowedPalette: [Int]
}

let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let palette: [RGBA] = [
    RGBA(r: 0x20, g: 0x23, b: 0x3B, a: 255),
    RGBA(r: 0x4A, g: 0x52, b: 0x6D, a: 255),
    RGBA(r: 0xFF, g: 0xF6, b: 0xD5, a: 255),
    RGBA(r: 0xF4, g: 0xDF, b: 0xB3, a: 255),
    RGBA(r: 0x2F, g: 0x4C, b: 0x8A, a: 255),
    RGBA(r: 0x6E, g: 0xB6, b: 0xE9, a: 255),
    RGBA(r: 0x42, g: 0xA9, b: 0x9C, a: 255),
    RGBA(r: 0x70, g: 0xB4, b: 0x5A, a: 255),
    RGBA(r: 0xFF, g: 0xC9, b: 0x5A, a: 255),
    RGBA(r: 0xF2, g: 0x8B, b: 0x4B, a: 255),
    RGBA(r: 0xE9, g: 0x61, b: 0x68, a: 255),
    RGBA(r: 0x8D, g: 0x6A, b: 0xAE, a: 255),
    RGBA(r: 0xB9, g: 0x6E, b: 0x46, a: 255),
    RGBA(r: 0x75, g: 0x45, b: 0x34, a: 255),
    RGBA(r: 0x18, g: 0x24, b: 0x3D, a: 255),
]

let jobs: [Job] = [
    Job(source: "src/assets/pixel/pet/source/style/hair-atlas-v2.png", columns: 3, cell: 0, output: "src/assets/pixel/pet/hair/short-side-part.png", targetX: 18, targetY: 8, targetWidth: 28, targetHeight: 20, allowedPalette: [0, 12, 13, 14]),
    Job(source: "src/assets/pixel/pet/source/style/hair-atlas-v2.png", columns: 3, cell: 1, output: "src/assets/pixel/pet/hair/curly-crop.png", targetX: 17, targetY: 8, targetWidth: 30, targetHeight: 21, allowedPalette: [0, 12, 13, 14]),
    Job(source: "src/assets/pixel/pet/source/style/hair-atlas-v2.png", columns: 3, cell: 2, output: "src/assets/pixel/pet/hair/ponytail.png", targetX: 16, targetY: 8, targetWidth: 36, targetHeight: 25, allowedPalette: [0, 12, 13, 14]),
    Job(source: "src/assets/pixel/pet/source/style/jersey-atlas-v1.png", columns: 2, cell: 0, output: "src/assets/pixel/pet/costume/jersey-home.png", targetX: 18, targetY: 35, targetWidth: 28, targetHeight: 22, allowedPalette: [0, 1, 2, 3, 4, 14]),
    Job(source: "src/assets/pixel/pet/source/style/jersey-atlas-v1.png", columns: 2, cell: 1, output: "src/assets/pixel/pet/costume/jersey-away.png", targetX: 18, targetY: 35, targetWidth: 28, targetHeight: 22, allowedPalette: [0, 1, 2, 3, 4, 14]),
    Job(source: "src/assets/pixel/pet/source/style/cap-navy-v1.png", columns: 1, cell: 0, output: "src/assets/pixel/pet/costume/cap-navy.png", targetX: 17, targetY: 3, targetWidth: 30, targetHeight: 13, allowedPalette: [0, 2, 3, 4, 9, 10, 14]),
    Job(source: "src/assets/pixel/pet/source/style/handheld-atlas-v1.png", columns: 2, cell: 0, output: "src/assets/pixel/pet/costume/handheld-glove.png", targetX: 42, targetY: 36, targetWidth: 12, targetHeight: 14, allowedPalette: [0, 8, 9, 12, 13, 14]),
    Job(source: "src/assets/pixel/pet/source/style/handheld-atlas-v1.png", columns: 2, cell: 1, output: "src/assets/pixel/pet/costume/handheld-ball.png", targetX: 42, targetY: 40, targetWidth: 7, targetHeight: 7, allowedPalette: [0, 2, 3, 10, 14]),
]

func load(_ path: String) throws -> Raster {
    let url = root.appendingPathComponent(path) as CFURL
    guard let source = CGImageSourceCreateWithURL(url, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        throw NSError(domain: "extract-layers", code: 1, userInfo: [NSLocalizedDescriptionKey: "Cannot load \(path)"])
    }
    let width = image.width
    let height = image.height
    var bytes = [UInt8](repeating: 0, count: width * height * 4)
    guard let context = CGContext(
        data: &bytes,
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: width * 4,
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue
    ) else { throw NSError(domain: "extract-layers", code: 2) }
    context.interpolationQuality = .none
    context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
    var pixels = [RGBA]()
    pixels.reserveCapacity(width * height)
    for index in stride(from: 0, to: bytes.count, by: 4) {
        let alpha = bytes[index + 3]
        if alpha == 0 {
            pixels.append(RGBA(r: 0, g: 0, b: 0, a: 0))
        } else {
            let scale = 255.0 / Double(alpha)
            pixels.append(RGBA(
                r: UInt8(min(255, Int((Double(bytes[index]) * scale).rounded()))),
                g: UInt8(min(255, Int((Double(bytes[index + 1]) * scale).rounded()))),
                b: UInt8(min(255, Int((Double(bytes[index + 2]) * scale).rounded()))),
                a: alpha
            ))
        }
    }
    return Raster(width: width, height: height, pixels: pixels)
}

func save(_ raster: Raster, _ path: String) throws {
    var bytes = [UInt8]()
    bytes.reserveCapacity(raster.width * raster.height * 4)
    for pixel in raster.pixels {
        bytes.append(pixel.r)
        bytes.append(pixel.g)
        bytes.append(pixel.b)
        bytes.append(pixel.a)
    }
    guard let provider = CGDataProvider(data: Data(bytes) as CFData),
          let image = CGImage(
            width: raster.width,
            height: raster.height,
            bitsPerComponent: 8,
            bitsPerPixel: 32,
            bytesPerRow: raster.width * 4,
            space: CGColorSpaceCreateDeviceRGB(),
            bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue | CGBitmapInfo.byteOrder32Big.rawValue),
            provider: provider,
            decode: nil,
            shouldInterpolate: false,
            intent: .defaultIntent
          ) else { throw NSError(domain: "extract-layers", code: 3) }
    let output = root.appendingPathComponent(path)
    try FileManager.default.createDirectory(at: output.deletingLastPathComponent(), withIntermediateDirectories: true)
    guard let destination = CGImageDestinationCreateWithURL(output as CFURL, UTType.png.identifier as CFString, 1, nil) else {
        throw NSError(domain: "extract-layers", code: 4)
    }
    CGImageDestinationAddImage(destination, image, nil)
    guard CGImageDestinationFinalize(destination) else { throw NSError(domain: "extract-layers", code: 5) }
}

func nearestPalette(_ pixel: RGBA, allowed: [Int]) -> RGBA {
    allowed.map { palette[$0] }.min { left, right in
        let lr = Int(pixel.r) - Int(left.r), lg = Int(pixel.g) - Int(left.g), lb = Int(pixel.b) - Int(left.b)
        let rr = Int(pixel.r) - Int(right.r), rg = Int(pixel.g) - Int(right.g), rb = Int(pixel.b) - Int(right.b)
        return lr * lr + lg * lg + lb * lb < rr * rr + rg * rg + rb * rb
    }!
}

func bounds(in source: Raster, x0: Int, x1: Int) -> (Int, Int, Int, Int) {
    var minX = x1, minY = source.height, maxX = x0, maxY = 0
    for y in 0..<source.height {
        for x in x0..<x1 where source[x, y].a >= 160 {
            minX = min(minX, x); minY = min(minY, y)
            maxX = max(maxX, x); maxY = max(maxY, y)
        }
    }
    return (minX, minY, maxX, maxY)
}

for job in jobs {
    let source = try load(job.source)
    let cellWidth = source.width / job.columns
    let x0 = job.cell * cellWidth
    let x1 = job.cell == job.columns - 1 ? source.width : x0 + cellWidth
    let (minX, minY, maxX, maxY) = bounds(in: source, x0: x0, x1: x1)
    guard minX <= maxX, minY <= maxY else { throw NSError(domain: "extract-layers", code: 6) }
    let cropWidth = maxX - minX + 1
    let cropHeight = maxY - minY + 1
    var output = Raster(width: 64, height: 64, pixels: [RGBA](repeating: RGBA(r: 0, g: 0, b: 0, a: 0), count: 4096))
    for dy in 0..<job.targetHeight {
        for dx in 0..<job.targetWidth {
            let sx = minX + min(cropWidth - 1, dx * cropWidth / job.targetWidth)
            let sy = minY + min(cropHeight - 1, dy * cropHeight / job.targetHeight)
            let pixel = source[sx, sy]
            if pixel.a >= 160 {
                var mapped = nearestPalette(pixel, allowed: job.allowedPalette)
                mapped.a = 255
                output[job.targetX + dx, job.targetY + dy] = mapped
            }
        }
    }
    // Preserve the current first-launch eye and mouth registrations. Hair may retain
    // below-cap fringe and side locks, but it must never bake over facial controls.
    if job.output.contains("/hair/") {
        for y in 19...24 { for x in 24...39 {
            output[x, y] = RGBA(r: 0, g: 0, b: 0, a: 0)
        }}
        for y in 29...30 { for x in 29...34 {
            output[x, y] = RGBA(r: 0, g: 0, b: 0, a: 0)
        }}
    }
    try save(output, job.output)
    let written = try load(job.output)
    let writtenBounds = bounds(in: written, x0: 0, x1: written.width)
    print("\(job.output): source=\(minX),\(minY)-\(maxX),\(maxY) target=\(job.targetX),\(job.targetY) \(job.targetWidth)x\(job.targetHeight) written=\(writtenBounds)")
}

func over(_ bottom: Raster, _ top: Raster) -> Raster {
    var result = bottom
    for index in result.pixels.indices where top.pixels[index].a == 255 {
        result.pixels[index] = top.pixels[index]
    }
    return result
}

func previewSheet(_ paths: [String], columns: Int, scale: Int, checkerboard: Bool) throws -> Raster {
    let rows = Int(ceil(Double(paths.count) / Double(columns)))
    var sheet = Raster(width: columns * 64 * scale, height: rows * 64 * scale, pixels: [RGBA](repeating: palette[2], count: columns * 64 * scale * rows * 64 * scale))
    for (index, path) in paths.enumerated() {
        let item = try load(path)
        let cellX = (index % columns) * 64 * scale
        let cellY = (index / columns) * 64 * scale
        for y in 0..<64 {
            for x in 0..<64 {
                var pixel = item[x, y]
                if pixel.a == 0 {
                    pixel = checkerboard && ((x / 4 + y / 4) % 2 == 0) ? palette[3] : palette[2]
                    pixel.a = 255
                }
                for sy in 0..<scale { for sx in 0..<scale {
                    sheet[cellX + x * scale + sx, cellY + y * scale + sy] = pixel
                }}
            }
        }
    }
    return sheet
}

let layerPaths = jobs.map(\.output)
try save(try previewSheet(layerPaths, columns: 4, scale: 2, checkerboard: true), "src/assets/pixel/pet/previews/style/style-layers-contact-sheet.png")

let manifestAnchors = [(32, 12), (32, 12), (32, 12), (32, 38), (32, 38), (32, 10), (45, 43), (45, 43)]
func anchorSheet(_ paths: [String], anchors: [(Int, Int)], columns: Int, scale: Int) throws -> Raster {
    let rows = Int(ceil(Double(paths.count) / Double(columns)))
    let cellSize = 64 * scale
    var sheet = Raster(width: columns * cellSize, height: rows * cellSize, pixels: [RGBA](repeating: palette[2], count: columns * cellSize * rows * cellSize))
    for (index, pair) in zip(paths, anchors).enumerated() {
        let item = try load(pair.0)
        let (anchorX, anchorY) = pair.1
        let cellX = (index % columns) * cellSize
        let cellY = (index / columns) * cellSize
        for y in 0..<64 { for x in 0..<64 {
            var pixel = ((x / 4 + y / 4) % 2 == 0) ? palette[3] : palette[2]
            if item[x, y].a == 255 { pixel = item[x, y] }
            if y == anchorY && abs(x - anchorX) <= 4 { pixel = palette[10] }
            if x == anchorX && abs(y - anchorY) <= 4 { pixel = palette[5] }
            pixel.a = 255
            for sy in 0..<scale { for sx in 0..<scale {
                sheet[cellX + x * scale + sx, cellY + y * scale + sy] = pixel
            }}
        }}
    }
    return sheet
}
try save(try anchorSheet(layerPaths, anchors: manifestAnchors, columns: 4, scale: 2), "src/assets/pixel/pet/previews/style/style-anchor-preview.png")

let paletteKeys = Set(palette.map { "\($0.r),\($0.g),\($0.b)" })
for (job, anchor) in zip(jobs, manifestAnchors) {
    let asset = try load(job.output)
    let visible = asset.pixels.enumerated().filter { $0.element.a == 255 }
    let alphaValues = Set(asset.pixels.map(\.a))
    let colors = Set(visible.map { "\($0.element.r),\($0.element.g),\($0.element.b)" })
    let invalidColors = colors.subtracting(paletteKeys)
    let visibleBelowLimit = visible.contains { $0.offset / 64 > 56 }
    let cornersClear = [asset[0, 0], asset[63, 0], asset[0, 63], asset[63, 63]].allSatisfy { $0.a == 0 }
    let writtenBounds = bounds(in: asset, x0: 0, x1: 64)
    let anchorInsideBounds = anchor.0 >= writtenBounds.0 && anchor.0 <= writtenBounds.2 && anchor.1 >= writtenBounds.1 && anchor.1 <= writtenBounds.3
    guard asset.width == 64, asset.height == 64, alphaValues.isSubset(of: [0, 255]), invalidColors.isEmpty, !visible.isEmpty, !visibleBelowLimit, cornersClear, anchorInsideBounds else {
        throw NSError(domain: "extract-layers", code: 7, userInfo: [NSLocalizedDescriptionKey: "Validation failed for \(job.output)"])
    }
    print("validated \(job.output): visible=\(visible.count) colors=\(colors.count) bounds=\(writtenBounds) anchor=\(anchor)")
}

func visibleMask(_ asset: Raster, notCoveredBy occluder: Raster) -> Set<Int> {
    Set(asset.pixels.indices.filter { asset.pixels[$0].a == 255 && occluder.pixels[$0].a == 0 })
}

let capOccluder = try load("src/assets/pixel/pet/costume/cap-navy.png")
let hairAssets = try layerPaths.prefix(3).map { try load($0) }
let hairMasks = hairAssets.map { visibleMask($0, notCoveredBy: capOccluder) }
let protectedEyes = try load("src/assets/pixel/pet/eyes/round.png")
let protectedLips = try load("src/assets/pixel/pet/lips/smile.png")
for (index, hair) in hairAssets.enumerated() {
    let eyeIntrusions = hair.pixels.indices.filter { hair.pixels[$0].a == 255 && protectedEyes.pixels[$0].a == 255 }.count
    let lipIntrusions = hair.pixels.indices.filter { hair.pixels[$0].a == 255 && protectedLips.pixels[$0].a == 255 }.count
    guard eyeIntrusions == 0, lipIntrusions == 0 else { throw NSError(domain: "extract-layers", code: 10, userInfo: [NSLocalizedDescriptionKey: "Hair \(index) occludes protected face controls"])}
    print("face-safe hair[\(index)]: eyeIntrusions=0 lipIntrusions=0")
}
for (index, mask) in hairMasks.enumerated() {
    guard mask.count >= 32 else { throw NSError(domain: "extract-layers", code: 8, userInfo: [NSLocalizedDescriptionKey: "Hair \(index) has insufficient cap-exposed identity pixels"])}
    print("cap-exposed hair[\(index)]=\(mask.count)")
}
for left in 0..<hairMasks.count { for right in (left + 1)..<hairMasks.count {
    let symmetricDifference = hairMasks[left].symmetricDifference(hairMasks[right]).count
    let union = hairMasks[left].union(hairMasks[right]).count
    let jaccard = union == 0 ? 1.0 : Double(hairMasks[left].intersection(hairMasks[right]).count) / Double(union)
    guard symmetricDifference >= 20, jaccard <= 0.82 else { throw NSError(domain: "extract-layers", code: 9, userInfo: [NSLocalizedDescriptionKey: "Hair \(left)/\(right) remain insufficiently distinct under cap"])}
    print("cap-distinct hair[\(left)]/hair[\(right)]: xor=\(symmetricDifference) jaccard=\(String(format: "%.3f", jaccard))")
}}

let modularBasePath = "src/assets/pixel/pet/body/preset-rookie.png"
if FileManager.default.fileExists(atPath: root.appendingPathComponent(modularBasePath).path) {
    var base = try load(modularBasePath)
    base = over(base, try load("src/assets/pixel/pet/body/type-compact.png"))
    base = over(base, try load("src/assets/pixel/pet/face/cheerful.png"))
    base = over(base, try load("src/assets/pixel/pet/eyes/round.png"))
    base = over(base, try load("src/assets/pixel/pet/lips/smile.png"))
    let short = try load("src/assets/pixel/pet/hair/short-side-part.png")
    let curly = try load("src/assets/pixel/pet/hair/curly-crop.png")
    let pony = try load("src/assets/pixel/pet/hair/ponytail.png")
    let home = try load("src/assets/pixel/pet/costume/jersey-home.png")
    let away = try load("src/assets/pixel/pet/costume/jersey-away.png")
    let cap = try load("src/assets/pixel/pet/costume/cap-navy.png")
    let glove = try load("src/assets/pixel/pet/costume/handheld-glove.png")
    let ball = try load("src/assets/pixel/pet/costume/handheld-ball.png")
    let cappedHair = [over(over(base, short), cap), over(over(base, curly), cap), over(over(base, pony), cap)]
    let cappedHairPaths = [
        "src/assets/pixel/pet/previews/style/cap-on-short.png",
        "src/assets/pixel/pet/previews/style/cap-on-curly.png",
        "src/assets/pixel/pet/previews/style/cap-on-ponytail.png",
    ]
    for (preview, path) in zip(cappedHair, cappedHairPaths) { try save(preview, path) }
    try save(try previewSheet(cappedHairPaths, columns: 3, scale: 1, checkerboard: true), "src/assets/pixel/pet/previews/style/hair-cap-on-native.png")
    try save(try previewSheet(cappedHairPaths, columns: 3, scale: 4, checkerboard: true), "src/assets/pixel/pet/previews/style/hair-cap-on-4x.png")
    let composites = [
        over(over(over(base, short), home), glove),
        over(over(over(base, curly), away), ball),
        over(over(over(base, pony), home), glove),
        over(over(over(over(base, short), home), cap), glove),
        over(over(over(over(base, curly), away), cap), ball),
        over(over(over(base, pony), home), cap),
    ]
    let compositePaths = [
        "src/assets/pixel/pet/previews/style/composite-short-home-no-cap-glove.png",
        "src/assets/pixel/pet/previews/style/composite-curly-away-no-cap-ball.png",
        "src/assets/pixel/pet/previews/style/composite-ponytail-home-no-cap-glove.png",
        "src/assets/pixel/pet/previews/style/composite-short-home-cap-glove.png",
        "src/assets/pixel/pet/previews/style/composite-curly-away-cap-ball.png",
        "src/assets/pixel/pet/previews/style/composite-ponytail-home-cap-no-handheld.png",
    ]
    for (composite, path) in zip(composites, compositePaths) { try save(composite, path) }
    try save(try previewSheet(compositePaths, columns: 3, scale: 2, checkerboard: true), "src/assets/pixel/pet/previews/style/style-composite-preview.png")
}
