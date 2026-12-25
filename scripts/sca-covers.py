"""Apply the SCA-Lab covers to the published PDFs, preserving interior pages."""
from pathlib import Path
from io import BytesIO
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

public = Path(__file__).resolve().parents[1]/'public'
lab = public/'projects/sca-lab'
fonts = Path.home()/'.codex/skills/canvas-design/canvas-fonts'
for alias, name in [('Headline','BigShoulders-Bold'),('Label','DMMono-Regular')]:
    pdfmetrics.registerFont(TTFont(alias,str(fonts/(name+'.ttf'))))

def artwork(w,h,deck,inside=False):
    stream = BytesIO()
    c = Canvas(stream,pagesize=(w,h))
    if inside:
        c.drawImage(str(lab/'canopy.jpg'),37,130,520,292.5)
    else:
        band = h-w*9/16 if deck else 132
        c.setFillColorRGB(.06,.065,.065)
        c.drawImage(str(lab/'canopy.jpg'),0,h-w*9/16,w,w*9/16)
        c.rect(0,0,w,band,fill=1,stroke=0)
        c.setFillColorRGB(.98,.97,.93)
        c.setFont('Headline',band*.50)
        c.drawString(30,band*.4,'SCA-Lab' if deck else 'GEORGE MA')
        c.setFont('Label',13)
        c.drawString(32,band*.15,'JUNCTION 8  /  ROOF GARDEN' if deck else 'SPATIAL + INDUSTRIAL DESIGN')
        c.drawRightString(w-32,band*.75,'SPATIAL + INTERACTION DESIGN' if deck else 'PORTFOLIO  /  2026')
        c.drawRightString(w-32,band*.15,'MA SHUN NGAI GEORGE' if deck else 'georgema2011@gmail.com')
        c.setFillColorRGB(1,.71,.2)
        c.rect(w-64,band*.46,32,3,stroke=0,fill=1)
    c.save()
    return PdfReader(BytesIO(stream.getvalue())).pages[0]

for path,deck in [(lab/'sca-lab-presentation.pdf',True),(public/'george-ma-portfolio.pdf',False)]:
    writer=PdfWriter(clone_from=str(path))
    page=writer.pages[0]
    w,h=map(float,(page.mediabox.width,page.mediabox.height))
    for key in ['/Contents','/Annots','/Resources']:
        page.pop(key,None)
    page.merge_page(artwork(w,h,deck))
    if not deck:
        intro=next(p for p in writer.pages if 'PROJECT 06' in p.extract_text() and 'SCA-Lab' in p.extract_text())
        intro.merge_page(artwork(960,600,False,True))
    tmp=path.with_suffix('.tmp')
    writer.write(str(tmp))
    assert len(PdfReader(tmp).pages)==len(PdfReader(path).pages)
    tmp.replace(path)
