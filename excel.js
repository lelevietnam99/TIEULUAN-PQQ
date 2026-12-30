// XLSX gồm các tệp XML UTF-8 trong một gói ZIP không nén. Không gửi dữ liệu ra ngoài.
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,n)=>{
 for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;
 return n;
});
function zip(files){
 const parts=[],directory=[];
 let offset=0;
 for(const [path,xml] of Object.entries(files)){
  const name=encoder.encode(path),data=encoder.encode(xml);
  let crc=0xffffffff;
  for(const byte of data)crc=crcTable[(crc^byte)&255]^(crc>>>8);
  const local=new DataView(new ArrayBuffer(30));
  local.setUint32(0,0x04034b50,true);
  local.setUint16(4,20,true);
  local.setUint16(12,33,true);
  local.setUint32(14,~crc,true);
  local.setUint32(18,data.length,true);
  local.setUint32(22,data.length,true);
  local.setUint16(26,name.length,true);
  const entry=new DataView(new ArrayBuffer(46));
  entry.setUint32(0,0x02014b50,true);
  entry.setUint16(4,20,true);
  new Uint8Array(entry.buffer,6,26).set(new Uint8Array(local.buffer,4));
  entry.setUint32(42,offset,true);
  parts.push(local,name,data);
  directory.push(entry,name);
  offset+=30+name.length+data.length;
 }
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);
 end.setUint16(8,directory.length/2,true);
 end.setUint16(10,directory.length/2,true);
 end.setUint32(12,directory.reduce((n,p)=>n+p.byteLength,0),true);
 end.setUint32(16,offset,true);
 return new Blob([...parts,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
const xml=s=>String(s).replace(/[^\x09\x0a\x0d\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10ffff}]/gu,'')
 .replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const relations=items=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.join('')+'</Relationships>';
function relationship(id,type,path,external=false){
 return `<Relationship Id="r${id}" Type="${rel}/${type}" Target="${xml(path)}" ${external?'TargetMode="External"':''}/>`;
}
function styles(){
 const fonts=[['203D37',11],['FFFFFF',16,true],['FFFFFF',11,true],['15665B',11,false,true],['6A4524',10]];
 const formats=[[0,0],[1,2],[4,3],[2,4],[0,0],[0,5],[3,0],[3,5],[0,0,true],[0,5,true]];
 return `<styleSheet xmlns="${ns}">
 <fonts count="5">${fonts.map(([color,size,b,u])=>`<font>${b?'<b/>':''}${u?'<u/>':''}<sz val="${size}"/><color rgb="FF${color}"/><name val="Calibri"/></font>`).join('')}</fonts>
 <fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
 ${['103D38','F6EFDD','226658','EDF5F1'].map(c=>`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills>
 <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
 <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
 <cellXfs count="${formats.length}">${formats.map(([font,fill,center])=>`<xf numFmtId="0" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyAlignment="1" applyFont="1" applyFill="1"><alignment vertical="center" horizontal="${center?'center':'left'}" wrapText="1"/></xf>`).join('')}</cellXfs>
 <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
 </styleSheet>`;
}
// Chuỗi được ghi dưới dạng văn bản, kể cả khi tên bài bắt đầu bằng dấu bằng.
function cell(address,value,style){
 return `<c r="${address}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(value).replace(/_x[\da-f]{4}_/gi,m=>'_x005F_'+m.slice(1))}</t></is></c>`;
}
function row(i,height,cells){
 return `<row r="${i}" ht="${height}" customHeight="1">${cells}</row>`;
}
export function saveExcel(entries,subset,missing){
 const now=new Date();
 const date=now.toLocaleDateString('vi-VN');
 const stamp=[now.getFullYear(),now.getMonth()+1,now.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
 const label=subset?'Kết quả đã lọc':missing.length?'Danh sách hiện có':'Toàn bộ danh sách';
 const subtitle=label+'   •   '+entries.length+' bài   •   Ngày xuất '+date+(missing.length?'   •   Chưa tải được '+missing.length+' võ đường (xem cuối bảng)':'');
 const body=[row(1,34,cell('A1','PHẬT QUANG QUYỀN    /    DANH SÁCH TIỂU LUẬN',1)),row(2,25,cell('A2',subtitle,2))];
 const headers=['STT','Tên bài tiểu luận','Họ tên võ sinh','Võ đường','Cấp đai môn phái','Google Drive'];
 body.push(row(3,30,headers.map((v,i)=>cell('ABCDEF'[i]+3,v,3)).join('')));
 const links=[],targets=[];
 entries.forEach((r,i)=>{
  const n=i+4,odd=i%2;
  const fields=[r.title||'Tiểu luận của '+r.name,r.name,r.club,r.belt];
  const height=Math.max(34,16*Math.max(...fields.map((s,k)=>Math.ceil(s.length/[38,22,23,16][k])))+8);
  let cells=`<c r="A${n}" s="${8+odd}"><v>${i+1}</v></c>`;
  cells+=fields.map((v,k)=>cell('BCDE'[k]+n,v,4+odd)).join('');
  if(r.url){
   links.push(`<hyperlink ref="F${n}" r:id="r${n}"/>`);
   targets.push(relationship(n,'hyperlink',r.url,true));
  }
  cells+=cell('F'+n,r.url?'Mở bài trên Drive':'Link không hợp lệ',r.url?6+odd:4+odd);
  body.push(row(n,height,cells));
 });
 const end=entries.length+3;
 const merges=['A1:F1','A2:F2'];
 missing.forEach((club,i)=>{
  const n=end+i+2;
  body.push(row(n,24,cell('A'+n,'Chưa tải được dữ liệu · '+club,2)));
  merges.push('A'+n+':F'+n);
 });
 const sheet=`<worksheet xmlns="${ns}" xmlns:r="${rel}">
 <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
 <sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
 <cols>${[9,49,29,30,23,23].map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>
 <sheetData>${body.join('')}</sheetData><autoFilter ref="A3:F${end}"/>
 <mergeCells count="${merges.length}">${merges.map(ref=>`<mergeCell ref="${ref}"/>`).join('')}</mergeCells>
 ${links.length?'<hyperlinks>'+links.join('')+'</hyperlinks>':''}
 <pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>
 <pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>
 </worksheet>`;
 const blob=zip({
 '[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${mime}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${mime}styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${mime}worksheet+xml"/></Types>`,
 '_rels/.rels':relations([relationship(1,'officeDocument','xl/workbook.xml')]),
 'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="Tiểu luận" sheetId="1" r:id="r1"/></sheets><definedNames><definedName name="_xlnm.Print_Titles" localSheetId="0">'Tiểu luận'!$1:$3</definedName></definedNames></workbook>`,
 'xl/_rels/workbook.xml.rels':relations([relationship(1,'worksheet','worksheets/sheet1.xml'),relationship(2,'styles','styles.xml')]),
 'xl/styles.xml':styles(),
 'xl/worksheets/sheet1.xml':sheet,
 'xl/worksheets/_rels/sheet1.xml.rels':relations(targets)
 });
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);
 a.download='Tieu-luan-PQQ-'+stamp+(subset?'-da-loc':'')+(missing.length?'-chua-du':'')+'.xlsx';
 document.body.append(a);
 a.click();
 a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
