"""Rebuild source boards, then extract the game's PNGs. Python 3, Pillow, numpy, opencv-python."""
from pathlib import Path
from PIL import Image as I, ImageDraw, ImageFont, ImageFilter, ImageOps
import numpy as np
import cv2
import sys
HERE=Path(__file__).resolve().parents[1]
ART=HERE/'art'/'concept'
OUT=HERE/'assets'
def read(key):
    return I.open(ART/f'concept_{key}.png').convert('RGB')
def text(im,x,y,s,n,fill='#392419',center=False):
    f=ImageFont.truetype('msyhbd.ttc',n)
    ImageDraw.Draw(im).text((x,y),s,font=f,anchor='mm' if center else 'lm',fill=fill)
def rgb(x):
    return I.fromarray(np.uint8(np.clip(x,0,255)))
def resize(im,w,h):
    return im.resize((w,h),I.Resampling.LANCZOS)
def source_materials():
    rng=np.random.default_rng(98)
    def noise(w,h):
        return cv2.resize(rng.normal(size=(h,w)),(1024,1024),interpolation=cv2.INTER_CUBIC)
    y,x=np.mgrid[:1024,:1024]/1024
    scene=np.asarray(read('main_scene'))
    # Board sample below the running foot, specular highlights excluded.
    h,w=scene.shape[:2]
    wood_ref=np.median(scene[int(.84*h):int(.875*h),int(.25*w):int(.39*w)],axis=(0,1))
    base=np.clip(wood_ref,[186,112,59],[217,149,87])*.5+np.array([202,133,74])*.5
    dx=x+.006*noise(12,3)+.0012*noise(45,8)
    knots=0
    for a,b in [(.12,.22),(.68,.72),(.93,.36),(.31,.85)]:
        k=((x-a)*30)**2+((y-b)*12)**2
        dx+=.013*np.sin((x-a)*41)*np.exp(-k/3)
        knots+=np.exp(-k)*(-15+11*np.cos(k*8))-29*np.exp(-k*6)
    surf=noise(105,5)*4+noise(510,18)*2.5+noise(950,810)*1.6+knots
    surf+=np.sin(dx*850)*1.4+np.sin(dx*160+noise(11,4)*1.1)*4
    surf+=np.array([-6,4,0,5,-5])[np.int32(x*5)]
    surf-=np.exp(-((x*5+.5)%1-.5)**2/.00003)*28
    wood=rgb(base+surf[:,:,None]*[1,.77,.52])
    # Repeating glazed tiles, with wraparound brick offsets.
    row=np.int32(y*12)
    col=np.int32(x*6+.5*(row%2))%6
    u=(x*6+.5*(row%2))%1
    v=y*12%1
    a=np.maximum(abs(u-.5)*2-.916,0)
    b=np.maximum(abs(v-.5)-.416,0)
    d=.07-np.sqrt(a*a+b*b)
    color=np.array([68,65,63])+rng.normal(size=(12,6,1))[row,col]*6+noise(62,49)[:,:,None]*1.6
    lum=(np.exp(-((d-.024)*70)**2)*16*(.85-v)+np.exp(-((v-.078)*100)**2)*7)
    tiles=rgb(np.where(d[:,:,None]>0,color+lum[:,:,None],[32,29,26]))
    wave=x*3+y+.26*np.sin(y*6.283-.3)+.05*np.sin(y*12.566+x*6.283)
    offset=abs((wave+.5)%1-.5)
    fat=np.clip((.055+.018*np.cos(y*6.283+x*6.283)-offset)*77,0,1)
    meat=np.array([218,66,66])+(noise(7,4)*5+noise(300,350)*1.7+6*np.sin(wave*13)+10*np.exp(-offset*11))[:,:,None]
    tuna=rgb(meat*(1-fat[:,:,None])+fat[:,:,None]*[255,218,197])
    coat=rgb(np.array([246,243,236])+(np.sin(x*804.25)*np.cos(y*804.25)*4+noise(512,512)*1.2)[:,:,None])
    chart=I.new('RGB',(2240,2456),'#f7ecd8')
    text(chart,64,83,'别切我！     /     质感与配色',54)
    text(chart,1820,84,'MATERIALS     04',34)
    for j,(im,s) in enumerate(zip([wood,tiles,tuna,coat],['蜂蜜榉木   /   案板','烟灰釉砖   /   后墙','赤身脂纹   /   金枪鱼','暖白斜纹   /   厨师服'])):
        a,b=64+1088*(j%2),160+1152*(j//2)
        chart.paste(im,(a,b))
        text(chart,a,b+1070,s,35)
    chart.save(ART/'concept_materials.png')

def trim(im,pad=0):
    im=im.crop(im.getbbox())
    return ImageOps.expand(im,border=pad,fill=(0,0,0,0))
def brand():
    a=np.asarray(read('brand')).astype(np.float32)
    r,g,b=a.transpose(2,0,1)
    d=g-np.maximum(r,b)
    alpha=np.clip((239-d)/234,0,1)
    n,labels,stats,_=cv2.connectedComponentsWithStats(np.uint8(alpha>.08))
    a[:,:,1]-=(1-alpha)*250
    clean=np.clip(a/np.maximum(alpha[:,:,None],.01),0,255)
    ids=[j for j in range(1,n) if stats[j,-1]>150]
    top=[j for j in ids if stats[j,1]<590]
    bottom=sorted([j for j in ids if stats[j,1]>=590],key=lambda j:stats[j,0])
    assert len(bottom)==4
    ui={}
    for name,cc in zip(['logo','icon_weight','icon_timer','icon_dodge','icon_knife'],[top]+[[j] for j in bottom]):
        layer=rgb(clean).convert('RGBA')
        layer.putalpha(I.fromarray(np.uint8(255*alpha*np.isin(labels,cc))))
        if name=='logo':
            ui[name]=ImageOps.pad(trim(layer), (1248,592),method=I.Resampling.LANCZOS,color=(0,0,0,0))
        else:
            ui[name]=ImageOps.expand(ImageOps.pad(trim(layer),(242,242),method=I.Resampling.LANCZOS,color=(0,0,0,0)),7)
    return ui

def cards():
    raw=read('ingredients')
    portraits={}
    for j,(name,box) in enumerate(zip(['tofu','tuna','carrot'],[(0,0,378,360),(0,366,378,708),(0,709,378,1086)])):
        im=raw.crop(box)
        a=np.asarray(im).astype('float32')
        # Keep all bright specular highlights inside the silhouette.
        fg=np.uint8(np.min(a,axis=2)<241)
        contours,_=cv2.findContours(fg,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        mask=cv2.drawContours(np.zeros_like(fg),[max(contours,key=cv2.contourArea)],-1,255,-1)
        matte=I.fromarray(mask).filter(ImageFilter.GaussianBlur(.54))
        im.putalpha(matte)
        p=trim(im)
        k=min(680/p.width,606/p.height)
        p=resize(p,round(p.width*k),round(p.height*k))
        card=I.new('RGBA',(768,1024))
        x=(768-p.width)//2
        y=(1024-p.height)//2
        draw=ImageDraw.Draw(card)
        draw.ellipse((160,y+p.height-42,620,y+p.height+19),fill='#3E16099F')
        card=card.filter(ImageFilter.GaussianBlur(24))
        card.alpha_composite(p,(x,y))
        draw=ImageDraw.Draw(card)
        for cx,cy,r in [(91,269,28),(689,265,16),(680,720,29),(76,730,14)]:
            if j==2 and cx==647:continue
            draw.polygon([(cx,cy-r),(cx+r*.24,cy-r*.22),(cx+r*.72,cy),(cx+r*.24,cy+r*.22),(cx,cy+r),(cx-r*.24,cy+r*.22),(cx-r*.72,cy),(cx-r*.24,cy-r*.22)],fill='#FFE7A0')
        portraits['card_'+name]=card
    return portraits

def board_ui():
    ui=brand()
    food=cards()
    board=I.new('RGB',(1620,1580),'#f8efdf')
    text(board,68,84,'别切我！    /    选角与对局',50)
    text(board,1276,84,'MOBILE     9 × 16',31)
    def paste(im,part,cx,cy,w,h):
        part=ImageOps.contain(part,(w,h),method=I.Resampling.LANCZOS)
        im.alpha_composite(part,(cx-part.width//2,cy-part.height//2))
    for j in range(2):
        mobile=I.new('RGBA',(720,1280),'#160E13')
        bg=resize(read('main_scene'),720,960).convert('RGBA')
        mobile.alpha_composite(bg,(0,70 if j else 39))
        grad=I.new('RGBA',mobile.size,(23,12,11,0))
        y=np.arange(1280)
        grad.putalpha(I.fromarray(np.uint8(np.clip(np.maximum((270-y)/155,(y-(815 if j else 655))/210),0,1)*255)[:,None]).resize(mobile.size))
        mobile=I.alpha_composite(mobile,grad)
        d=ImageDraw.Draw(mobile)
        if not j:
            paste(mobile,ui['logo'],360,116,455,215)
            text(mobile,360,831,'选一位逃跑高手',32,'#fff3d9',True)
            for k,(im,label,mass) in enumerate(zip(food.values(),['豆腐','金枪鱼','胡萝卜'],['1000 g','4000 g','1500 g'])):
                c=136+224*k
                d.rounded_rectangle((c-102,875,c+102,1124),28,'#523023' if k==0 else '#2d211e','#FFB347' if k==0 else '#684738',5 if k==0 else 2)
                paste(mobile,im.crop((0,195,768,829)),c,959,185,150)
                text(mobile,c,1054,label,30,'#FFF3D9',True)
                text(mobile,c,1093,mass,23,'#F3C597',True)
            d.rounded_rectangle((32,1150,688,1244),33,'#ffab3c')
            text(mobile,360,1195,'开始挑战',39,'#391B11',True)
        else:
            for cx,label,ic in [(175,'100% · 1000 g','weight'),(546,'30.0 s','timer')]:
                d.rounded_rectangle((cx-139,48,cx+139,137),45,'#35201a','#a97043',3)
                paste(mobile,ui['icon_'+ic],cx-88,92,64,64)
                text(mobile,cx+35,91,label,24 if ic=='weight' else 30,'#fff3d9',True)
            d.rounded_rectangle((228,177,492,250),38,'#5E180D','#ffab3c',3)
            paste(mobile,ui['icon_knife'],280,214,57,57)
            text(mobile,390,212,'蓄力重斩',30,'#FFD899',True)
            paste(mobile,ui['icon_dodge'],360,1096,108,77)
            text(mobile,360,1188,'左右滑动，躲开菜刀',35,'#ffede0',True)
        mask=I.new('L',mobile.size)
        ImageDraw.Draw(mask).rounded_rectangle((0,0,719,1279),49,fill=255)
        board.paste(mobile,(60+780*j,165),mask)
        text(board,420+780*j,1505,['01     食材选择','02     刀锋预警'][j],35,center=True)
    board.save(ART/'concept_ui.png')

def export():
    for name in ['main_scene','chef','ingredients','brand','materials','ui']:
        assert (ART/f'concept_{name}.png').is_file()
    OUT.mkdir(exist_ok=True)
    for key,im in {**brand(),**cards()}.items():
        im.save(OUT/f'{key}.png')
    chart=read('materials')
    for j,s in enumerate(['wood_board','tile_wall','tuna','chef_coat']):
        x,y=64+1088*(j%2),160+1152*(j//2)
        im=chart.crop((x,y,x+1024,y+1024))
        if j!=0:im=resize(im,512,512)
        im.save(OUT/f'tex_{s}.png')
if __name__=='__main__':
    if sys.argv[1:]==['concept']:
        source_materials()
        board_ui()
    elif sys.argv[1:]==['export']:
        export()
    else:
        raise SystemExit('Run concept, review the PNGs, then run export.')


