# Adds the tenge sign (U+20B8) from a font's latin-ext subset to its latin subset, so pages with prices need no latin-ext file.
# Both subsets come from the same source font (same axes, regions, upem); the glyph is a simple outline.
# Usage: python3 -I tenge.py <latin.woff2> <latin-ext.woff2> <out.woff2>
import sys,copy
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
src_main,src_ext,out=sys.argv[1:4]
main=TTFont(src_main,lazy=False);ext=TTFont(src_ext,lazy=False)
for font in (main,ext):
    for tag in list(font.keys()):
        if tag!='GlyphOrder':font[tag]
assert main['head'].unitsPerEm==ext['head'].unitsPerEm
name=ext.getBestCmap()[0x20B8]
assert name not in main.getGlyphOrder()
glyph=copy.deepcopy(ext['glyf'][name])
assert not glyph.isComposite()
if hasattr(glyph,'program'):
    from fontTools.ttLib.tables import ttProgram
    glyph.program=ttProgram.Program();glyph.program.fromBytecode(b'')
order=main.getGlyphOrder()+[name]
main['glyf'].glyphs[name]=glyph
main['glyf'].glyphOrder=order
main.setGlyphOrder(order)
main['hmtx'].metrics[name]=ext['hmtx'].metrics[name]
if 'vmtx' in main and 'vmtx' in ext:main['vmtx'].metrics[name]=ext['vmtx'].metrics[name]
for table in main['cmap'].tables:
    if table.isUnicode():table.cmap[0x20B8]=name
if 'gvar' in main:
    assert [a.axisTag for a in main['fvar'].axes]==[a.axisTag for a in ext['fvar'].axes]
    main['gvar'].variations[name]=copy.deepcopy(ext['gvar'].variations.get(name,[]))
def regions(table):
    return [[(r.StartCoord,r.PeakCoord,r.EndCoord) for r in reg.VarRegionAxis] for reg in table.VarStore.VarRegionList.Region]
MAPS=('AdvWidthMap','LsbMap','RsbMap','AdvHeightMap','TsbMap','BsbMap','VOrgMap')
for tag in ('HVAR','VVAR'):
    if tag not in main:continue
    hm,he=main[tag].table,ext[tag].table
    assert regions(hm)==regions(he),'region lists differ'
    for attr in MAPS:
        mm,me=getattr(hm,attr,None),getattr(he,attr,None)
        if mm is None:continue
        idx=me.mapping[name];outer,inner=idx>>16,idx&0xFFFF
        vd=he.VarStore.VarData[outer];deltas=list(vd.Item[inner]);rix=list(vd.VarRegionIndex)
        target=None
        for o,cand in enumerate(hm.VarStore.VarData):
            if list(cand.VarRegionIndex)==rix:target=(o,cand);break
        if target is None:
            cand=ot.VarData();cand.VarRegionIndex=rix;cand.VarRegionCount=len(rix);cand.Item=[];cand.NumShorts=0
            hm.VarStore.VarData.append(cand);hm.VarStore.VarDataCount=len(hm.VarStore.VarData);target=(len(hm.VarStore.VarData)-1,cand)
        o,cand=target;cand.Item.append(deltas);cand.ItemCount=len(cand.Item)
        mm.mapping[name]=(o<<16)|(len(cand.Item)-1)
if 'GDEF' in main and main['GDEF'].table.GlyphClassDef and ext['GDEF'].table.GlyphClassDef:
    c=ext['GDEF'].table.GlyphClassDef.classDefs.get(name)
    if c:main['GDEF'].table.GlyphClassDef.classDefs[name]=c
main['OS/2'].setUnicodeRanges(main['OS/2'].recalcUnicodeRanges(main))
main.flavor='woff2'
main.save(out)
check=TTFont(out)
assert check.getBestCmap()[0x20B8]==name
print(out.split('/')[-1],'glyphs',len(check.getGlyphOrder()))
