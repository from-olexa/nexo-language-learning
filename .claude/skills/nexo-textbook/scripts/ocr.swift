import Vision
import AppKit
// Usage: swift ocr.swift img1.png [img2.png ...]  -> prints lines (top-to-bottom) per image
for path in CommandLine.arguments.dropFirst() {
  guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { print("!! cannot read \(path)"); continue }
  let req = VNRecognizeTextRequest()
  req.recognitionLevel = .accurate
  req.recognitionLanguages = (ProcessInfo.processInfo.environment["OCR_LANG"] ?? "ko-KR,en-US").components(separatedBy: ",")
  req.usesLanguageCorrection = false
  try? VNImageRequestHandler(cgImage: cg).perform([req])
  print("=== \(path)")
  let obs = (req.results ?? []).sorted { a, b in
    abs(a.boundingBox.midY - b.boundingBox.midY) > 0.008 ? a.boundingBox.midY > b.boundingBox.midY : a.boundingBox.minX < b.boundingBox.minX }
  for o in obs { if let t = o.topCandidates(1).first { print(String(format: "[%.2f,%.2f] ", o.boundingBox.minX, 1 - o.boundingBox.maxY) + t.string) } }
}
