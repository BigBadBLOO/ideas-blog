import PDFKit
import AppKit
let a=CommandLine.arguments
let d=PDFDocument(url:URL(fileURLWithPath:a[1]))!
for i in 0..<d.pageCount { let p=d.page(at:i)!; let b=p.bounds(for:.mediaBox); let s=1240/b.width
 let r=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:1240,pixelsHigh:Int(b.height*s),bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
 NSGraphicsContext.saveGraphicsState(); let c=NSGraphicsContext(bitmapImageRep:r)!; NSGraphicsContext.current=c
 c.cgContext.setFillColor(.white); c.cgContext.fill(CGRect(x:0,y:0,width:1240,height:2000)); c.cgContext.scaleBy(x:s,y:s); p.draw(with:.mediaBox,to:c.cgContext); NSGraphicsContext.restoreGraphicsState()
 try! r.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"\(a[2])-\(i+1).png")) }
print(d.pageCount)
