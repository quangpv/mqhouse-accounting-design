const money=n=>new Intl.NumberFormat("vi-VN").format(Math.round(n||0))+" đ";
const moneyInline=n=>new Intl.NumberFormat("vi-VN").format(Math.round(n||0))+"&nbsp;đ";
const plainNumber=n=>new Intl.NumberFormat("vi-VN").format(Math.round(n||0));
const fmtCoef=v=>String(toNumber(v));
const compact=n=>new Intl.NumberFormat("vi-VN",{notation:"compact",maximumFractionDigits:1}).format(n);
const toNumber=v=>Number(String(v??0).replace(/[^\d.-]/g,""))||0;
const moneyFields=["deposit","roomPrice","projectCommission","depositRevenue","gdtcRevenue","vat","netRevenue"];
const formatMoneyInput=v=>v!==undefined&&v!==null&&v!==""?money(toNumber(v)):"";
const fmtDate=v=>v?new Date(v).toLocaleDateString("vi-VN"):"";
const monthFromDate=v=>v?String(v).slice(0,7):"";
const isCanceledTransaction=tx=>tx.dealType==="Hủy giao dịch";
const calcProjectCommission=tx=>Math.round(toNumber(tx.roomPrice)*toNumber(tx.commissionRate));
const calcDepositRevenue=tx=>isCanceledTransaction(tx)?0:Math.round(toNumber(tx.projectCommission||calcProjectCommission(tx))*toNumber(tx.ratio));
const calcGdtcRevenue=tx=>!isCanceledTransaction(tx)&&(tx.dealType==="GDTC"||tx.dealType==="Đã Thu HH")?calcDepositRevenue(tx):0;
const calcVat=tx=>Math.round(calcGdtcRevenue(tx)*0.1);
const calcNetRevenue=tx=>Math.round(calcGdtcRevenue(tx)-calcVat(tx));
const dealTypes=["Giao dịch cọc","GDTC","Đã Thu HH","Hủy giao dịch"];
const regions=[];
const districts=["TP Thủ Đức","Thủ Đức","Quận 1","Quận 2","Quận 3","Quận 4","Quận 5","Quận 6","Quận 7","Quận 8","Quận 9","Quận 10","Quận 11","Quận 12","Bình Thạnh","Tân Bình","Tân Phú","Phú Nhuận","Gò Vấp","Bình Tân","Bình Chánh","Nhà Bè","Hóc Môn","Củ Chi","Cần Giờ"];
const basePaymentRoutes=["TKDN","Tiền mặt"];
const paymentRouteOptions=()=>[...basePaymentRoutes,...regionCatalog.filter(r=>!basePaymentRoutes.includes(r))];
const defaultPeople={};
const baseDefaultPeople=JSON.parse(JSON.stringify(defaultPeople));
const roles={
  admin:{name:"Admin tổng",title:"Quản lý hệ thống",scope:"Toàn quyền",hero:"Quản lý tài khoản, phân quyền và dữ liệu toàn hệ thống."},
  director:{name:"Giám đốc",title:"Tổng quan điều hành",scope:"Toàn công ty",hero:"Một màn hình để nhìn toàn bộ doanh thu, dòng tiền và chi phí lương."},
  accountant:{name:"Kế toán",title:"Trung tâm kế toán",scope:"Toàn công ty",hero:"Nhập liệu một lần, đối soát rõ ràng và chốt lương có kiểm soát."},
  hr:{name:"Hành chính nhân sự",title:"Trung tâm hành chính nhân sự",scope:"Toàn công ty",hero:"Tạo hồ sơ nhân sự gốc, kiểm soát KPI tháng và đề xuất điều chỉnh hệ số lương trước khi đẩy dữ liệu sang kế toán."},
  employee:{name:"Nhân Viên Sale",title:"Nhân Viên Sale",scope:"Theo mã nhân viên",hero:"Xem giao dịch kế toán đã nhập, theo dõi giao dịch của mình, bảng lương và KPI hằng tháng."},
  teamManager:{name:"Quản lý Team",title:"Hiệu quả team",scope:"Theo team phụ trách",hero:"Xem giao dịch của team, bảng lương và KPI toàn bộ nhân sự trực thuộc team."},
  regionManager:{name:"Quản lý Khu Vực",title:"Hiệu quả khu vực",scope:"Theo khu vực phụ trách",hero:"Xem giao dịch, bảng lương và KPI của toàn bộ nhân sự, team thuộc khu vực."}
};
const teams=[];
let teamCatalog=teams.map(t=>t.team);
let regionCatalog=[...regions];
let teamRegionMap={};
let teamManagerMap={};
let teamManagerKpiPerformanceMap={};
let regionOwnerMap=Object.fromEntries(regions.map(r=>[r,""]));
let kpiSettings={
  bonusThreshold:27000000,
  bonusAmount:1000000,
  raiseRules:{
    ".45":{next:.5,threshold:20000000,months:2},
    ".5":{next:.6,threshold:30000000,months:2},
    ".6":{next:.7,threshold:150000000,months:6},
    ".7":{next:"",threshold:0,months:0}
  },
  maintainRules:{
    ".45":{threshold:10000000,months:2},
    ".5":{threshold:15000000,months:2},
    ".6":{threshold:20000000,months:2},
    ".7":{threshold:25000000,months:2}
  },
  basicFailThreshold:10000000,
  basicFailMonths:2
};
const KPI_REVIEW_MONTHS=2;
const HSL_06_TO_07_REVIEW_MONTHS=6;
let managerSalarySettings={rules:[
  {from:50000000,baseSalary:3500000,kpiRate:.07},
  {from:91000000,baseSalary:6000000,kpiRate:.08},
  {from:151000000,baseSalary:9000000,kpiRate:.09},
  {from:251000000,baseSalary:15000000,kpiRate:.10}
],regionRules:{},regionProfitTransfers:[]};
const people=[];
people.forEach(p=>{
  p.phone=p.phone||"";
  p.birthDate=p.birthDate||"";
  p.salaryCoefSince=p.salaryCoefSince||monthFromDate(p.startDate)||selectedPeriodMonth();
  p.employmentStatus=p.employmentStatus||"Đang hoạt động";
  p.salaryHistory=p.salaryHistory||[{month:p.salaryCoefSince,coef:p.salaryCoef,note:"Hệ số ban đầu"}];
  if(p.team&&!teamCatalog.includes(p.team))teamCatalog.push(p.team);
  if(p.region&&!regionCatalog.includes(p.region))regionCatalog.push(p.region);
  if(p.team&&p.region&&!teamRegionMap[p.team])teamRegionMap[p.team]=p.region;
  defaultPeople[p.code]={name:p.name,team:p.team,region:p.region,bankAccount:p.bankAccount,bank:p.bank,salaryCoef:p.salaryCoef};
});
teamCatalog.forEach(t=>teamRegionMap[t]=teamRegionMap[t]||regionCatalog[0]||"");
regionCatalog.forEach(r=>regionOwnerMap[r]=regionOwnerMap[r]||"");
let hrActions=Object.fromEntries(people.map(p=>[p.code,"Chờ duyệt"]));
let payrollStatus=Object.fromEntries(people.map(p=>[p.code,"Chưa chốt"]));
let payrollMonthStatus={};
let payrollDeductions=Object.fromEntries(people.map(p=>[p.code,0]));
let payrollAdvances=Object.fromEntries(people.map(p=>[p.code,0]));
let transactions=[];
let txSeq=transactions.length+1;
let lastTransactionImportBatchId="";
let customerLeads=[];
let customerLeadSeq=1;
function normalizeTransaction(tx){
  if(!tx.id)tx.id="TX"+txSeq++;
  tx.date=tx.date||fmtDate(tx.depositDate);
  tx.depositDate=normalizeImportDate(tx.depositDate)||"";
  tx.dealType=tx.dealType||"GDTC";
  tx.customer=tx.customer||"";
  tx.phone=tx.phone||"";
  tx.ownerInfo=tx.ownerInfo||"";
  tx.project=tx.project||"";
  tx.district=tx.district||"";
  tx.room=tx.room||"";
  tx.deposit=toNumber(tx.deposit);
  tx.roomPrice=toNumber(tx.roomPrice||tx.revenue||0);
  tx.term=toNumber(tx.term||12);
  tx.commissionRate=normalizeImportPercent(tx.commissionRate,0.5);
  const importedWithEmptyProjectCommission=tx.importBatchId&&!toNumber(tx.projectCommission);
  tx.projectCommission=tx.projectCommission!==undefined&&tx.projectCommission!==""&&!importedWithEmptyProjectCommission?toNumber(tx.projectCommission):calcProjectCommission(tx);
  tx.expectedGdtcDate=normalizeImportDate(tx.expectedGdtcDate)||"";
  tx.actualGdtcDate=normalizeImportDate(tx.actualGdtcDate)||"";
  tx.gdtcMonth=tx.actualGdtcDate?monthFromDate(tx.actualGdtcDate):"";
  tx.commissionDate=normalizeImportDate(tx.commissionDate)||"";
  tx.saleStructure=tx.saleStructure||tx.employeeCode||"";
  tx.employeeCode=tx.employeeCode||"";
  tx.employee=tx.employee||defaultPeople[tx.employeeCode]?.name||"";
  tx.team=tx.team||defaultPeople[tx.employeeCode]?.team||"";
  tx.region=tx.region||defaultPeople[tx.employeeCode]?.region||"";
  tx.ratio=toNumber(tx.ratio||1);
  tx.depositRevenue=tx.depositRevenue!==undefined&&!importedWithEmptyProjectCommission?toNumber(tx.depositRevenue):calcDepositRevenue(tx);
  tx.gdtcRevenue=tx.gdtcRevenue!==undefined&&!importedWithEmptyProjectCommission?toNumber(tx.gdtcRevenue):calcGdtcRevenue(tx);
  tx.vat=tx.vat!==undefined&&!importedWithEmptyProjectCommission?toNumber(tx.vat):calcVat(tx);
  tx.netRevenue=tx.netRevenue!==undefined&&!importedWithEmptyProjectCommission?toNumber(tx.netRevenue):calcNetRevenue(tx);
  if(isCanceledTransaction(tx)){
    tx.depositRevenue=0;
    tx.gdtcRevenue=0;
    tx.vat=0;
    tx.netRevenue=0;
  }
  tx.revenue=tx.gdtcRevenue||tx.depositRevenue||toNumber(tx.revenue);
  tx.batch=tx.batch||"Chưa chốt";
  tx.status=tx.status||tx.dealType;
  tx.paymentRoute=tx.paymentRoute||"";
  tx.receiptSentDate=normalizeImportDate(tx.receiptSentDate)||"";
  tx.paymentDueDate=normalizeImportDate(tx.paymentDueDate)||"";
  return tx;
}
function recalcTransaction(tx, updateProjectCommission=true){
  if(updateProjectCommission)tx.projectCommission=calcProjectCommission(tx);
  tx.depositRevenue=calcDepositRevenue(tx);
  tx.gdtcRevenue=calcGdtcRevenue(tx);
  tx.vat=calcVat(tx);
  tx.netRevenue=calcNetRevenue(tx);
  tx.revenue=tx.gdtcRevenue||tx.depositRevenue;
  return tx;
}
function repairTransactionIds(){
  const seen=new Set();
  let maxSeq=0;
  transactions.forEach(tx=>{
    const match=String(tx.id||"").match(/^TX(\d+)$/i);
    if(match)maxSeq=Math.max(maxSeq,toNumber(match[1]));
  });
  txSeq=maxSeq+1;
  transactions.forEach(tx=>{
    const current=String(tx.id||"").trim();
    if(!current||seen.has(current)){
      tx.id=`TX${txSeq++}`;
    }
    seen.add(tx.id);
  });
}
const customerStatuses=["Mới","Đang tư vấn","Đã đi xem","Đang đàm phán","Đã cọc","GDTC","Không còn nhu cầu"];
const customerTemperatures=["Nóng","Lạnh"];
const customerSources=["Facebook","Zalo","Giới thiệu","Khách cũ","Khách Pass","Nhà Tốt","Bất động sản","Khác"];
function normalizeCustomerSource(source){
  const value=String(source||"").trim();
  return ["Data CTY","Data cty","Data công ty"].includes(value)?"Khách Pass":value;
}
function normalizeCustomerLead(lead){
  lead.id=lead.id||"KH"+customerLeadSeq++;
  lead.ownerCode=lead.ownerCode||lead.employeeCode||"";
  lead.ownerName=lead.ownerName||defaultPeople[lead.ownerCode]?.name||"";
  lead.createdAt=lead.createdAt||new Date().toISOString();
  lead.updatedAt=lead.updatedAt||lead.createdAt;
  lead.customerName=lead.customerName||lead.name||"";
  lead.phone=lead.phone||"";
  lead.need=lead.need||"";
  lead.budget=toNumber(lead.budget);
  lead.districts=Array.isArray(lead.districts)?lead.districts.filter(Boolean):String(lead.district||"").split(/[,;]+/).map(x=>x.trim()).filter(Boolean);
  lead.district=lead.districts.join(", ");
  lead.project=lead.project||"";
  lead.moveInDate=normalizeImportDate(lead.moveInDate)||"";
  lead.source=normalizeCustomerSource(lead.source)||"Facebook";
  lead.status=customerStatuses.includes(lead.status)?lead.status:"Mới";
  lead.temperature=customerTemperatures.includes(lead.temperature)?lead.temperature:"Lạnh";
  lead.nextFollowDate=normalizeImportDate(lead.nextFollowDate)||"";
  lead.lastContactDate=normalizeImportDate(lead.lastContactDate)||(lead.createdAt?String(lead.createdAt).slice(0,10):"");
  lead.note=lead.note||"";
  return lead;
}
function repairCustomerLeadIds(){
  const seen=new Set();
  let maxSeq=0;
  customerLeads.forEach(lead=>{
    const match=String(lead.id||"").match(/^KH(\d+)$/i);
    if(match)maxSeq=Math.max(maxSeq,toNumber(match[1]));
  });
  customerLeadSeq=maxSeq+1;
  customerLeads.forEach(lead=>{
    const current=String(lead.id||"").trim();
    if(!current||seen.has(current))lead.id=`KH${customerLeadSeq++}`;
    seen.add(lead.id);
  });
}
function activeCustomerOwner(){
  const person=activePerson();
  return {code:person?.code||state.employeeCode||currentUser()?.employeeCode||"",name:person?.name||currentUser()?.name||""};
}
function customerLeadRows(){
  const owner=activeCustomerOwner();
  return customerLeads.filter(lead=>sameCatalogValue(lead.ownerCode,owner.code));
}
function isCustomerFollowOverdue(lead){
  return lead.nextFollowDate&&lead.nextFollowDate<todayKey()&&!["Đã cọc","GDTC","Không còn nhu cầu"].includes(lead.status);
}
function isCustomerFollowToday(lead){
  return lead.nextFollowDate===todayKey()&&!["Đã cọc","GDTC","Không còn nhu cầu"].includes(lead.status);
}
function filteredCustomerLeads(){
  const query=String(state.customerQuery||"").trim().toLowerCase();
  const budgetMin=toNumber(state.customerBudgetMin);
  const budgetMax=toNumber(state.customerBudgetMax);
  return customerLeadRows()
    .filter(lead=>!query||[lead.customerName,lead.phone,lead.need,lead.district,lead.project,lead.note].some(v=>String(v||"").toLowerCase().includes(query)))
    .filter(lead=>!budgetMin||toNumber(lead.budget)>=budgetMin)
    .filter(lead=>!budgetMax||toNumber(lead.budget)<=budgetMax)
    .filter(lead=>!state.customerDistrictFilter||(lead.districts||[]).some(d=>sameCatalogValue(d,state.customerDistrictFilter))||sameCatalogValue(lead.district,state.customerDistrictFilter))
    .filter(lead=>!state.customerStatus||lead.status===state.customerStatus)
    .filter(lead=>!state.customerTemperature||lead.temperature===state.customerTemperature)
    .filter(lead=>{
      if(!state.customerFollowFilter)return true;
      if(state.customerFollowFilter==="today")return isCustomerFollowToday(lead);
      if(state.customerFollowFilter==="overdue")return isCustomerFollowOverdue(lead);
      if(state.customerFollowFilter==="week"){
        if(!lead.nextFollowDate)return false;
        const today=currentAccountingDate();
        const weekEnd=new Date(today.getFullYear(),today.getMonth(),today.getDate());
        weekEnd.setDate(today.getDate()+7);
        const weekEndKey=`${weekEnd.getFullYear()}-${String(weekEnd.getMonth()+1).padStart(2,"0")}-${String(weekEnd.getDate()).padStart(2,"0")}`;
        return lead.nextFollowDate>=todayKey()&&lead.nextFollowDate<=weekEndKey;
      }
      return true;
    })
    .sort((a,b)=>Number(isCustomerFollowOverdue(b))-Number(isCustomerFollowOverdue(a))||Number(isCustomerFollowToday(b))-Number(isCustomerFollowToday(a))||String(a.nextFollowDate||"9999").localeCompare(String(b.nextFollowDate||"9999"))||String(b.updatedAt||"").localeCompare(String(a.updatedAt||"")));
}
transactions.forEach(normalizeTransaction);
transactions.length=0;
txSeq=1;
people.forEach(p=>{
  p.revenue=0;
  p.deals=0;
  p.income=0;
  p.kpiHistory={};
});
const APP_DATA_KEY="mqhouseLocalDataV2";
const DEFAULT_EMPLOYMENT_STATUS=people.find(p=>p.employmentStatus)?.employmentStatus||"Dang hoat dong";
const DEFAULT_PAYROLL_STATUS=Object.values(payrollStatus)[0]||"Chua chot";
const DEFAULT_HR_ACTION=Object.values(hrActions)[0]||"Cho duyet";
function refreshRuntimeData(){
  managerSalarySettings.regionProfitTransfers=Array.isArray(managerSalarySettings.regionProfitTransfers)?managerSalarySettings.regionProfitTransfers:[];
  Object.keys(defaultPeople).forEach(key=>delete defaultPeople[key]);
  Object.assign(defaultPeople,JSON.parse(JSON.stringify(baseDefaultPeople)));
  const canonicalRegions=[];
  const regionNameMap={};
  regionCatalog.forEach(region=>{
    const clean=String(region||"").trim();if(!clean)return;
    const match=findCatalogMatch(canonicalRegions,clean);
    const canonical=match||clean;
    if(!match)canonicalRegions.push(canonical);
    regionNameMap[normalizeCatalogKey(clean)]=canonical;
  });
  regionCatalog=canonicalRegions;
  managerSalarySettings.regionProfitTransfers.forEach(t=>{
    const matchedFrom=findCatalogMatch(regionCatalog,t.fromRegion);
    const matchedTo=findCatalogMatch(regionCatalog,t.toRegion);
    if(matchedFrom)t.fromRegion=matchedFrom;
    if(matchedTo)t.toRegion=matchedTo;
  });
  const canonicalTeams=[];
  const teamNameMap={};
  teamCatalog.forEach(team=>{
    const clean=String(team||"").trim();if(!clean)return;
    const match=findCatalogMatch(canonicalTeams,clean);
    const canonical=match||clean;
    if(!match)canonicalTeams.push(canonical);
    teamNameMap[normalizeCatalogKey(clean)]=canonical;
  });
  teamCatalog=canonicalTeams;
  const nextTeamRegionMap={};
  Object.entries(teamRegionMap||{}).forEach(([team,region])=>{
    const canonicalTeam=teamNameMap[normalizeCatalogKey(team)]||team;
    const canonicalRegion=regionNameMap[normalizeCatalogKey(region)]||region;
    if(canonicalTeam&&!nextTeamRegionMap[canonicalTeam])nextTeamRegionMap[canonicalTeam]=canonicalRegion||"";
  });
  teamRegionMap=nextTeamRegionMap;
  const nextRegionOwnerMap={};
  Object.entries(regionOwnerMap||{}).forEach(([region,owner])=>{
    const canonicalRegion=regionNameMap[normalizeCatalogKey(region)]||region;
    if(canonicalRegion&&!nextRegionOwnerMap[canonicalRegion])nextRegionOwnerMap[canonicalRegion]=owner||"";
  });
  regionOwnerMap=nextRegionOwnerMap;
  people.forEach(p=>{
    const matchedTeam=findCatalogMatch(teamCatalog,p.team);
    const matchedRegion=findCatalogMatch(regionCatalog,p.region);
    if(matchedTeam)p.team=matchedTeam;
    if(matchedRegion)p.region=matchedRegion;
    p.phone=p.phone||"";
    p.birthDate=p.birthDate||"";
    p.salaryCoefSince=p.salaryCoefSince||monthFromDate(p.startDate)||"2026-06";
    p.employmentStatus=p.employmentStatus||DEFAULT_EMPLOYMENT_STATUS;
    p.salaryHistory=p.salaryHistory||[{month:p.salaryCoefSince,coef:p.salaryCoef,note:"He so ban dau"}];
    p.achievementHistory=p.achievementHistory||[];
    if(p.team&&!teamCatalog.includes(p.team))teamCatalog.push(p.team);
    if(p.region&&!regionCatalog.includes(p.region))regionCatalog.push(p.region);
    if(p.team&&p.region&&!teamRegionMap[p.team])teamRegionMap[p.team]=p.region;
    defaultPeople[p.code]={name:p.name,team:p.team,region:p.region,bankAccount:p.bankAccount,bank:p.bank,salaryCoef:p.salaryCoef};
    payrollStatus[p.code]=payrollStatus[p.code]||DEFAULT_PAYROLL_STATUS;
    payrollDeductions[p.code]=payrollDeductions[p.code]||0;
    payrollAdvances[p.code]=payrollAdvances[p.code]||0;
    hrActions[p.code]=hrActions[p.code]||DEFAULT_HR_ACTION;
  });
  transactions.forEach(tx=>{
    const matchedTeam=findCatalogMatch(teamCatalog,tx.team);
    const matchedRegion=findCatalogMatch(regionCatalog,tx.region);
    if(matchedTeam)tx.team=matchedTeam;
    if(matchedRegion)tx.region=matchedRegion;
  });
  teamCatalog.forEach(t=>teamRegionMap[t]=teamRegionMap[t]||regionCatalog[0]||"");
  regionCatalog.forEach(r=>regionOwnerMap[r]=regionOwnerMap[r]||"");
  txSeq=1;
  transactions.forEach(normalizeTransaction);
  repairTransactionIds();
}
function loadAppData(){
  try{
    const saved=JSON.parse(localStorage.getItem(APP_DATA_KEY)||"null");
    if(!saved||typeof saved!=="object")return;
    if(Array.isArray(saved.people))people.splice(0,people.length,...saved.people);
    if(Array.isArray(saved.transactions))transactions.splice(0,transactions.length,...saved.transactions);
    if(Array.isArray(saved.teamCatalog))teamCatalog=saved.teamCatalog;
    if(Array.isArray(saved.regionCatalog))regionCatalog=saved.regionCatalog;
    if(saved.teamRegionMap&&typeof saved.teamRegionMap==="object")teamRegionMap=saved.teamRegionMap;
    if(saved.teamManagerMap&&typeof saved.teamManagerMap==="object")teamManagerMap=saved.teamManagerMap;
    if(saved.teamManagerKpiPerformanceMap&&typeof saved.teamManagerKpiPerformanceMap==="object")teamManagerKpiPerformanceMap=saved.teamManagerKpiPerformanceMap;
    if(saved.regionOwnerMap&&typeof saved.regionOwnerMap==="object")regionOwnerMap=saved.regionOwnerMap;
    if(saved.kpiSettings&&typeof saved.kpiSettings==="object")kpiSettings=saved.kpiSettings;
    if(saved.managerSalarySettings&&typeof saved.managerSalarySettings==="object")managerSalarySettings=saved.managerSalarySettings;
    if(saved.hrActions&&typeof saved.hrActions==="object")hrActions=saved.hrActions;
    if(saved.payrollStatus&&typeof saved.payrollStatus==="object")payrollStatus=saved.payrollStatus;
    if(saved.payrollMonthStatus&&typeof saved.payrollMonthStatus==="object")payrollMonthStatus=saved.payrollMonthStatus;
    if(saved.payrollDeductions&&typeof saved.payrollDeductions==="object")payrollDeductions=saved.payrollDeductions;
    if(saved.payrollAdvances&&typeof saved.payrollAdvances==="object")payrollAdvances=saved.payrollAdvances;
    if(saved.lastTransactionImportBatchId)lastTransactionImportBatchId=saved.lastTransactionImportBatchId;
    if(Array.isArray(saved.customerLeads))customerLeads=saved.customerLeads;
  }catch(e){console.warn("Cannot load local accounting data",e)}
  customerLeads.forEach(normalizeCustomerLead);
  repairCustomerLeadIds();
  refreshRuntimeData();
  saveAppData();
}
function saveAppData(){
  try{
    localStorage.setItem(APP_DATA_KEY,JSON.stringify({
      version:1,
      savedAt:new Date().toISOString(),
      people,
      transactions,
      teamCatalog,
      regionCatalog,
      teamRegionMap,
      teamManagerMap,
      teamManagerKpiPerformanceMap,
      regionOwnerMap,
      kpiSettings,
      managerSalarySettings,
      hrActions,
      payrollStatus,
      payrollMonthStatus,
      payrollDeductions,
      payrollAdvances,
      lastTransactionImportBatchId,
      customerLeads
    }));
  }catch(e){console.warn("Cannot save local accounting data",e)}
}
loadAppData();
let state={role:"director",employeeCode:"",page:"dashboard",query:"",ownerQuery:"",teamFilter:"",regionFilter:"",statusFilter:"",overdueFilter:"",thuMoneyFilter:"",collectionDateFilter:"",gdtcMonthFilter:"",overviewTeamFilter:"",overviewRegionFilter:"",payrollCodes:"",payrollTeam:"",payrollRegion:"",payrollStatusFilter:"",managerPayrollTeam:"",managerPayrollRegion:"",regionManagerPayrollQuery:"",regionManagerPayrollManager:"",regionManagerPayrollRegion:"",regionManagerProfitYear:"",trackingYear:"",trackingQuery:"",trackingTeam:"",trackingRegion:"",teamTrackingYear:"",teamTrackingQuery:"",teamTrackingTeam:"",teamTrackingRegion:"",rankingFilter:"all",hrQuery:"",hrTeam:"",hrRegion:"",hrStatus:"",hrCoef:"",hrEmploymentStatus:"",customerQuery:"",customerStatus:"",customerTemperature:"",customerFollowFilter:"",customerBudgetMin:"",customerBudgetMax:"",customerDistrictFilter:"",accountQuery:"",accountTeamFilter:"",accountRegionFilter:"",receiptQuery:"",receiptOwnerQuery:"",receiptRoomQuery:"",receiptTeam:"",receiptRegion:"",receiptStatus:"",receiptMonth:"",receiptNo:"",receiptDate:"",receiptRecipient:"Chủ đầu tư (CĐT) và BQL tòa nhà",receiptCdtSigner:"",receiptCompanySigner:"NGUYỄN VĂN TƯƠI",receiptNote:"",receiptSupportAmount:"",receiptAccountName:"CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ MQHOUSE GROUP",receiptAccountNumber:"2006411",receiptBank:"TMCP Công Thương Việt Nam (VietinBank) - CN4"};
const AUTH_USERS_KEY="mqhouseUsersV2";
const AUTH_SESSION_KEY="mqhouseSessionV2";
const PAGINATION_DEFAULTS={};
const PAGINATION_KEYS={
  dashboard:["dashboard.overview","dashboard.district","dashboard.ranking","dashboard.collection","dashboard.collection.route"],
  transactions:["transactions"],
  alerts:["alerts.missing","alerts.paymentLate","alerts.gdtcLate"],
  customers:["customers"],
  people:["people"],
  payroll:["payroll"],
  managerPayroll:["managerPayroll"],
  tracking:["tracking.kpiRevenue","tracking.paidGdtcAfterVat","tracking.incomeBeforeTax","tracking.tax","tracking.netIncome"],
  teamTracking:["teamTracking.dealCount","teamTracking.depositRevenue","teamTracking.gdtcRevenue","teamTracking.kpiRevenue","teamTracking.paidGdtcAfterVat"],
  regionManagerPayrolls:["regionManagerPayrolls","regionManagerPayrolls.profit"],
  settings:["settings.managerSalary","settings.profitTransfer"],
  accounts:["accounts"]
};
function paginationDefaultSize(key){return PAGINATION_DEFAULTS[key]||10}
function paginationState(key){
  state.pagination=state.pagination||{};
  state.pagination[key]=state.pagination[key]||{page:1,size:paginationDefaultSize(key)};
  const p=state.pagination[key];
  p.size=Number(p.size)||paginationDefaultSize(key);
  p.page=Math.max(1,Number(p.page)||1);
  return p;
}
function paginateRows(key,rows){
  const list=Array.isArray(rows)?rows:[];
  const p=paginationState(key);
  const total=list.length;
  const totalPages=Math.max(1,Math.ceil(total/p.size));
  if(p.page>totalPages)p.page=totalPages;
  const start=(p.page-1)*p.size;
  const shown=Math.min(start+p.size,total);
  const items=list.slice(start,start+p.size);
  return {items,page:p.page,totalPages,total,start,end:shown};
}
function paginationBar(key,pg){
  if(!pg||pg.totalPages<=1)return "";
  const p=paginationState(key);
  const pages=[];
  const start=Math.max(1,p.page-2),end=Math.min(pg.totalPages,p.page+2);
  if(start>1)pages.push(1);
  if(start>2)pages.push("...");
  for(let i=start;i<=end;i++)pages.push(i);
  if(end<pg.totalPages-1)pages.push("...");
  if(end<pg.totalPages)pages.push(pg.totalPages);
  const pagesHtml=pages.map(n=>n==="..."?`<span class="pagination-ellipsis">…</span>`:`<button type="button" class="pagination-page ${n===p.page?"active":""}" data-pagination-page="${n}">${n}</button>`).join("");
  const sizeHtml=[10,20,50,100].map(s=>`<option value="${s}" ${s===p.size?"selected":""}>${s}/trang</option>`).join("");
  return `<div class="pagination" data-pagination-key="${key}"><div class="pagination-info">${pg.total?`Hiển thị ${pg.start}–${pg.end} / ${pg.total} dòng`:"Không có dữ liệu"}</div><div class="pagination-nav"><button type="button" class="pagination-prev" data-pagination-key="${key}" ${p.page<=1?"disabled":""}>‹</button>${pagesHtml}<button type="button" class="pagination-next" data-pagination-key="${key}" ${p.page>=pg.totalPages?"disabled":""}>›</button></div><label class="pagination-size">Hiển thị<select class="pagination-size-select" data-pagination-key="${key}">${sizeHtml}</select></label></div>`;
}
function paginationUpdate(key){
  const page=Object.entries(PAGINATION_KEYS).find(([,keys])=>keys.includes(key))?.[0];
  if(page==="transactions")transactionPageUpdate("paginationNoFocus");
  else if(page==="customers")customerPageUpdate("paginationNoFocus");
  else if(page==="people")hrPageUpdate();
  else if(page==="payroll")payrollPageUpdate();
  else if(page==="tracking")trackingPageUpdate();
  else if(page==="teamTracking")teamTrackingPageUpdate();
  else if(page==="regionManagerPayrolls")regionManagerPayrollPageUpdate();
  else if(page==="accounts")accountsPageUpdate("paginationNoFocus");
  else render();
}
function resetPagination(page){
  const keys=PAGINATION_KEYS[page]||[];
  keys.forEach(key=>{const p=state.pagination&&state.pagination[key];if(p)p.page=1});
}
function bindPaginationEvents(){
  document.querySelectorAll(".pagination-prev,.pagination-next,.pagination-page").forEach(btn=>btn.onclick=e=>{
    const key=e.target.closest("[data-pagination-key]")?.dataset.paginationKey||e.target.dataset.paginationKey;
    const p=paginationState(key);
    if(e.target.classList.contains("pagination-prev"))p.page=Math.max(1,p.page-1);
    else if(e.target.classList.contains("pagination-next"))p.page+=1;
    else p.page=Number(e.target.dataset.paginationPage);
    paginationUpdate(key);
  });
  document.querySelectorAll(".pagination-size-select").forEach(select=>select.onchange=e=>{
    const key=e.target.dataset.paginationKey;
    const p=paginationState(key);
    p.size=Number(e.target.value)||20;
    p.page=1;
    paginationUpdate(key);
  });
}
const accountRoleLabels={admin:"Admin tổng",director:"Giám đốc",accountant:"Kế toán",hr:"Hành chính nhân sự",employee:"Nhân viên Sale",teamManager:"Quản lý Team",regionManager:"Quản lý Khu Vực"};
const roleCreateRules={admin:["admin","director","accountant","hr","employee","teamManager","regionManager"],hr:["employee","teamManager","regionManager"]};
function defaultAuthUsers(){
  const first=people[0]||{};
  return [
    {id:"U-ADMIN",username:"admin",password:"admin123",name:"Admin tổng",role:"admin",employeeCode:"",team:"",region:"",status:"active",createdBy:"system"},
    {id:"U-HR",username:"hr",password:"hr123",name:"Hành chính nhân sự",role:"hr",employeeCode:"",team:"",region:"",status:"active",createdBy:"system"},
    {id:"U-DIRECTOR",username:"giamdoc",password:"gd123",name:"Giám đốc",role:"director",employeeCode:"",team:"",region:"",status:"active",createdBy:"system"},
    {id:"U-ACCOUNTANT",username:"ketoan",password:"kt123",name:"Kế toán",role:"accountant",employeeCode:"",team:"",region:"",status:"active",createdBy:"system"},
    {id:"U-SALE",username:"sale",password:"sale123",name:first.name||"Nhân viên Sale",role:"employee",employeeCode:first.code||"",team:first.team||"",region:first.region||"",status:"active",createdBy:"system"},
    {id:"U-TEAM",username:"qlteam",password:"team123",name:"Quản lý Team",role:"teamManager",employeeCode:first.code||"",team:first.team||"",region:first.region||"",status:"active",createdBy:"system"},
    {id:"U-REGION",username:"qlkv",password:"kv123",name:"Quản lý Khu Vực",role:"regionManager",employeeCode:first.code||"",team:first.team||"",region:first.region||"",status:"active",createdBy:"system"}
  ];
}
function accountScopePreview(account){
  const person=people.find(p=>sameCatalogValue(p.code,account.employeeCode));
  const team=account.team||person?.team||"";
  const region=account.region||person?.region||teamRegionMap[team]||"";
  return {person,team,region};
}
function accountScopeError(account){
  const scope=accountScopePreview(account);
  if(account.role==="employee"&&!account.employeeCode)return "Tài khoản Sale cần gắn mã nhân sự";
  if(account.role==="teamManager"&&!scope.team)return "Tài khoản Quản lý Team cần chọn Team quản lý hoặc gắn mã nhân sự có Team";
  if(account.role==="regionManager"&&!scope.region)return "Tài khoản Quản lý Khu Vực cần chọn Khu vực quản lý hoặc gắn mã nhân sự có Khu vực";
  return "";
}
function hydrateAuthUserScope(user){
  let changed=false;
  const defaults=defaultAuthUsers();
  const defaultUser=defaults.find(x=>x.id===user.id||x.username===user.username);
  const canUseDefaultScope=user.createdBy==="system"&&["employee","teamManager","regionManager"].includes(user.role);
  if(canUseDefaultScope&&defaultUser){
    ["employeeCode","team","region"].forEach(field=>{
      if(!user[field]&&defaultUser[field]){user[field]=defaultUser[field];changed=true}
    });
    if((!user.name||user.name==="Nhân viên Sale")&&defaultUser.name){user.name=defaultUser.name;changed=true}
  }
  const scope=accountScopePreview(user);
  if(scope.person){
    if(!user.team&&scope.person.team){user.team=scope.person.team;changed=true}
    if(!user.region&&(scope.person.region||teamRegionMap[user.team])){user.region=scope.person.region||teamRegionMap[user.team];changed=true}
  }
  if(user.team&&!user.region&&teamRegionMap[user.team]){user.region=teamRegionMap[user.team];changed=true}
  return changed;
}
function loadAuthUsers(){
  try{
    const saved=JSON.parse(localStorage.getItem(AUTH_USERS_KEY)||"[]");
    if(Array.isArray(saved)&&saved.length){
      const merged=[...saved];
      defaultAuthUsers().forEach(u=>{if(!merged.some(x=>x.id===u.id||x.username===u.username))merged.push(u)});
      let changed=false;
      merged.forEach(u=>{if(hydrateAuthUserScope(u))changed=true});
      if(changed)localStorage.setItem(AUTH_USERS_KEY,JSON.stringify(merged));
      return merged;
    }
  }catch(e){}
  const seeded=defaultAuthUsers();
  localStorage.setItem(AUTH_USERS_KEY,JSON.stringify(seeded));
  return seeded;
}
let authUsers=loadAuthUsers();
let authSession=localStorage.getItem(AUTH_SESSION_KEY)||"";
function saveAuthUsers(){localStorage.setItem(AUTH_USERS_KEY,JSON.stringify(authUsers))}
function currentUser(){return authUsers.find(u=>u.id===authSession&&u.status!=="locked")}
function canManageAccounts(){return ["admin","hr"].includes(currentUser()?.role)}
function applyUserScope(user=currentUser(),resetPage=false){
  if(!user)return;
  state.role=user.role==="admin"?"director":user.role;
  if(user.employeeCode)state.employeeCode=user.employeeCode;
  if(resetPage){
    state.page=user.role==="hr"?"people":"dashboard";
    state.query="";
  }
}
function ensureAccountNav(){
  const nav=$("#nav");
  if(nav&&!nav.querySelector("[data-page='alerts']")){
    const transactions=nav.querySelector("[data-page='transactions']");
    const btn=document.createElement("button");
    btn.className="nav-item";
    btn.dataset.page="alerts";
    btn.innerHTML="<span>!</span>Cảnh báo";
    transactions?.after(btn);
    btn.onclick=()=>{state.page="alerts";document.querySelector(".sidebar").classList.remove("open");render()};
  }
  if(nav&&!nav.querySelector("[data-page='accounts']")){
    const settings=nav.querySelector("[data-page='settings']");
    const btn=document.createElement("button");
    btn.className="nav-item";
    btn.dataset.page="accounts";
    btn.innerHTML="<span>@</span>Tài khoản";
    settings?nav.insertBefore(btn,settings):nav.appendChild(btn);
    btn.onclick=()=>{state.page="accounts";document.querySelector(".sidebar").classList.remove("open");render()};
  }
  if(nav&&!nav.querySelector("[data-page='commissionReceipts']")){
    const payroll=nav.querySelector("[data-page='payroll']");
    const btn=document.createElement("button");
    btn.className="nav-item";
    btn.dataset.page="commissionReceipts";
    btn.innerHTML="<span>▣</span>Phiếu thu HH";
    payroll?nav.insertBefore(btn,payroll):nav.appendChild(btn);
    btn.onclick=()=>{state.page="commissionReceipts";document.querySelector(".sidebar").classList.remove("open");render()};
  }
  if(nav&&!nav.querySelector("[data-page='regionManagerPayrolls']")){
    const managerPayroll=nav.querySelector("[data-page='managerPayroll']");
    const payroll=nav.querySelector("[data-page='payroll']");
    const btn=document.createElement("button");
    btn.className="nav-item";
    btn.dataset.page="regionManagerPayrolls";
    btn.innerHTML="<span>₫</span>Bảng Lương QLKV";
    managerPayroll?nav.insertBefore(btn,managerPayroll):payroll?payroll.after(btn):nav.appendChild(btn);
    btn.onclick=()=>{state.page="regionManagerPayrolls";document.querySelector(".sidebar").classList.remove("open");render()};
  }
}
function renderLogin(){
  document.body.classList.add("auth-locked");
  if($("#loginScreen"))return;
  document.body.insertAdjacentHTML("beforeend",`<div class="login-screen" id="loginScreen"><form class="login-card" id="loginForm"><div class="login-logo"><img src="assets/mq-logo.png" alt="MQHouse"></div><p class="eyebrow">MQHOUSE FINANCE</p><h2>Đăng nhập hệ thống</h2><p class="login-hint">Tài khoản test: admin / admin123</p><label>Tài khoản<input name="username" autocomplete="username" required></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><button class="btn primary">Đăng nhập</button></form></div>`);
  $("#loginForm").onsubmit=e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.target).entries());
    const user=authUsers.find(u=>u.username===String(data.username||"").trim()&&u.password===String(data.password||"")&&u.status!=="locked");
    if(!user){showToast("Sai tài khoản, mật khẩu hoặc tài khoản đã khóa");return}
    authSession=user.id;
    localStorage.setItem(AUTH_SESSION_KEY,authSession);
    $("#loginScreen").remove();
    document.body.classList.remove("auth-locked");
    applyUserScope(user,true);
    render();
    showToast("Đã đăng nhập "+user.name);
  };
}
function logout(){
  authSession="";
  localStorage.removeItem(AUTH_SESSION_KEY);
  renderLogin();
}
const $=s=>document.querySelector(s);
const initials=name=>name.split(" ").slice(-2).map(x=>x[0]).join("").toUpperCase();
function fillDistrictOptions(){
  const list=$("#districtOptions");if(!list)return;
  list.innerHTML=districts.map(d=>`<option value="${d}"></option>`).join("");
}
function fillFormMonthOptions(){
  const select=$("#formGdtcMonth");if(!select)return;
  const selected=select.value||"";
  select.innerHTML=`<option value=""></option>`+selectableMonths().map(m=>`<option value="${m}" ${m===selected?"selected":""}>${periodShortLabel(m)}</option>`).join("");
}
function fillEmployeeFields(code,row){
  const found=defaultPeople[String(code||"").trim()];
  if(!found)return false;
  if(row.querySelector("[name='employee[]']"))row.querySelector("[name='employee[]']").value=found.name;
  if(row.querySelector("[name='team[]']"))row.querySelector("[name='team[]']").value=found.team;
  if(row.querySelector("[name='region[]']"))row.querySelector("[name='region[]']").value=found.region;
  return true;
}
function selectedPeriodMonth(){
  const label=$("#periodSelect")?.value||"Tháng 06/2026";
  const match=label.match(/(\d{2})\/(\d{4})/);
  return match?`${match[2]}-${match[1]}`:"2026-06";
}
function periodLabel(month){
  const [year,monthIndex]=month.split("-");
  return `Tháng ${monthIndex}/${year}`;
}
function periodShortLabel(month){
  if(!month)return "";
  const [year,monthIndex]=month.split("-");
  return `Tháng ${Number(monthIndex)}/${year}`;
}
function selectableMonths(){
  const currentYear=currentAccountingDate().getFullYear();
  const months=[];
  for(let year=currentYear-2;year<=currentYear+2;year++){
    for(let month=1;month<=12;month++)months.push(`${year}-${String(month).padStart(2,"0")}`);
  }
  return months;
}
function monthKey(date){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
}
function populatePeriodOptions(){
  const select=$("#periodSelect");if(!select)return;
  const current=monthKey(currentAccountingDate());
  const selected=selectedPeriodMonth()||current;
  const months=selectableMonths();
  select.innerHTML=months.map(m=>`<option value="${periodLabel(m)}" ${m===selected?"selected":""}>${periodLabel(m)}</option>`).join("");
}
function openAccountingMonth(){
  return monthKey(currentAccountingDate());
}
function currentAccountingDate(){
  return window.__mqhouseToday?new Date(window.__mqhouseToday):new Date();
}
function isMonthOpened(month){
  const [year,monthIndex]=month.split("-").map(Number);
  return currentAccountingDate()>=new Date(year,monthIndex-1,1);
}
function transactionMonth(tx){
  return tx.actualGdtcDate?monthFromDate(tx.actualGdtcDate):(tx.gdtcMonth||"");
}
function isCommissionCollected(tx){
  return isPaidStatus(tx);
}
const isDepositStatus=tx=>tx.dealType==="Giao dịch cọc";
const isGdtcStatus=tx=>tx.dealType==="GDTC";
const isPaidStatus=tx=>tx.dealType==="Đã Thu HH";
const dealUnits=tx=>isCanceledTransaction(tx)?0:toNumber(tx.ratio||0);
const formatDealCount=value=>{
  const n=Math.round(toNumber(value)*10)/10;
  return Number.isInteger(n)?String(n):String(n).replace(".",",");
};
function transactionMetrics(rows,month=selectedPeriodMonth()){
  return rows.reduce((a,x)=>{
    a.dealCount+=dealUnits(x);
    a.depositRevenue+=toNumber(x.depositRevenue);
    if(isGdtcStatus(x)||isPaidStatus(x)){
      a.gdtcRevenue+=toNumber(x.gdtcRevenue);
      a.gdtcVat+=toNumber(x.vat);
      a.netRevenue+=toNumber(x.netRevenue);
    }
    if(isPaidStatus(x)){
      a.paidGdtcRevenue+=toNumber(x.gdtcRevenue);
      a.paidVat+=toNumber(x.vat);
      a.paidNetRevenue+=toNumber(x.netRevenue);
    }
    if((isGdtcStatus(x)||isPaidStatus(x))&&displayPeriodMonth(x)===month)a.kpiRevenue+=toNumber(x.netRevenue);
    return a;
  },{dealCount:0,depositRevenue:0,gdtcRevenue:0,gdtcVat:0,netRevenue:0,paidGdtcRevenue:0,paidVat:0,paidNetRevenue:0,kpiRevenue:0});
}
function gdtcMonthKpiRevenue(rows,month=selectedPeriodMonth()){
  return rows.reduce((sum,x)=>(isGdtcStatus(x)||isPaidStatus(x))&&x.gdtcMonth===month?sum+toNumber(x.netRevenue):sum,0);
}
function personGdtcMonthKpiRevenue(p,month=selectedPeriodMonth()){
  return gdtcMonthKpiRevenue(transactions.filter(x=>x.employeeCode===p.code),month);
}
function displayPeriodMonth(tx){
  if(isCommissionCollected(tx)&&tx.commissionDate)return monthFromDate(tx.commissionDate);
  const txMonth=transactionMonth(tx);
  const openMonth=openAccountingMonth();
  return txMonth<openMonth&&isMonthOpened(openMonth)?openMonth:txMonth;
}
function belongsToSelectedPeriod(tx){
  return displayPeriodMonth(tx)===selectedPeriodMonth();
}
function activePerson(){
  const user=currentUser();
  if(user&&["employee","teamManager","regionManager"].includes(user.role)){
    const code=user.employeeCode||state.employeeCode;
    const person=people.find(p=>sameCatalogValue(p.code,code));
    if(person)return person;
    return {code:code||"",name:user.name||"",team:user.team||"",region:user.region||"",salaryCoef:.45,kpiHistory:{},deals:0,revenue:0,income:0,status:""};
  }
  return people.find(p=>p.code===state.employeeCode)||people[0]||{code:"",name:"",team:"",region:"",salaryCoef:.45,kpiHistory:{},deals:0,revenue:0,income:0,status:""};
}
function activeDisplayPerson(){
  const user=currentUser();
  const person=people.find(p=>sameCatalogValue(p.code,user?.employeeCode||state.employeeCode));
  if(person)return person;
  return {code:user?.employeeCode||user?.username||"",name:user?.name||"",team:user?.team||"",region:user?.region||"",salaryCoef:.45,kpiHistory:{},deals:0,revenue:0,income:0,status:""};
}
function activeTeam(){
  const user=currentUser();
  if(user?.role==="regionManager"&&user.team)return findCatalogMatch(teamCatalog,user.team)||user.team;
  if(user?.role==="teamManager"&&user.team)return findCatalogMatch(teamCatalog,user.team)||user.team;
  if(user?.role==="regionManager"&&user.employeeCode){
    const p=people.find(x=>sameCatalogValue(x.code,user.employeeCode));
    if(p?.team)return p.team;
  }
  if(user?.role==="teamManager"&&user.employeeCode){
    const p=people.find(x=>sameCatalogValue(x.code,user.employeeCode));
    if(p?.team)return p.team;
  }
  if(user&&["teamManager","regionManager"].includes(user.role))return "";
  return activePerson()?.team||teamCatalog[0]||"";
}
function activeRegion(){
  const user=currentUser();
  if(user?.role==="regionManager"&&user.region)return user.region;
  if(user?.role==="teamManager"&&user.region)return user.region;
  if(user&&["teamManager","regionManager"].includes(user.role)){
    const team=activeTeam();
    return activePerson()?.region||teamRegionMap[team]||"";
  }
  return activePerson()?.region||teamRegionMap[activeTeam()]||regionCatalog[0]||"";
}
function currentScopeWarning(){
  const user=currentUser();
  if(!user)return "";
  return accountScopeError({...user,team:activeTeam()||user.team,region:activeRegion()||user.region});
}
function scopeLabel(){
  if(state.role==="employee")return `${activePerson()?.name||"Nhân Viên Sale"} · ${activePerson()?.code||""}`;
  if(state.role==="teamManager")return `Team ${activeTeam()}`;
  if(state.role==="regionManager")return `Khu vực ${activeRegion()}`;
  return roles[state.role].scope;
}
function scopedAllTransactions(){
  const person=activePerson();
  if(state.role==="employee")return transactions.filter(x=>x.employeeCode===person?.code);
  if(state.role==="teamManager"){
    const team=activeTeam();
    const staff=people.filter(p=>sameCatalogValue(p.team,team));
    const codes=new Set(staff.map(p=>p.code));
    return transactions.filter(x=>codes.has(x.employeeCode)||(!x.employeeCode&&sameCatalogValue(x.team,team)));
  }
  if(state.role==="regionManager"){
    const region=activeRegion();
    const staff=people.filter(p=>sameCatalogValue(p.region,region));
    const codes=new Set(staff.map(p=>p.code));
    return transactions.filter(x=>codes.has(x.employeeCode)||(!x.employeeCode&&sameCatalogValue(x.region,region)));
  }
  return transactions;
}
function scopedTransactions(){
  return scopedAllTransactions().filter(belongsToSelectedPeriod);
}
function scopedPeople(){
  const person=activePerson();
  if(state.role==="employee")return people.filter(x=>x.code===person?.code);
  if(state.role==="teamManager")return people.filter(x=>sameCatalogValue(x.team,activeTeam()));
  if(state.role==="regionManager")return people.filter(x=>sameCatalogValue(x.region,activeRegion()));
  return people;
}
function personTransactionsForMonth(p,month){
  return transactions.filter(x=>x.employeeCode===p.code&&x.gdtcMonth===month);
}
function employeeMonthMetrics(p,month){
  const monthTx=transactions.filter(x=>x.employeeCode===p.code&&displayPeriodMonth(x)===month);
  const metrics=transactionMetrics(monthTx,month);
  const kpiRevenue=kpiForPersonMonth(p,month);
  return {...metrics,kpiRevenue,deals:metrics.dealCount};
}
function monthsForYear(year=selectedPayrollMonth().slice(0,4)){
  return Array.from({length:12},(_,i)=>`${year}-${String(i+1).padStart(2,"0")}`);
}
function filteredTransactions(){
  const source=state.gdtcMonthFilter?scopedAllTransactions():scopedTransactions();
  const useTeamFilter=state.role!=="employee"&&state.role!=="teamManager";
  const useRegionFilter=state.role!=="employee"&&state.role!=="teamManager"&&state.role!=="regionManager";
  const useCollectionDateFilter=state.role!=="employee"&&state.role!=="teamManager"&&state.role!=="regionManager";
  const usePaymentRouteFilter=state.role!=="employee"&&state.role!=="teamManager";
  const query=state.query.trim().toLowerCase();
  const ownerQuery=state.ownerQuery.trim().toLowerCase();
  const searchable=x=>[x.customer,x.phone,x.project,x.district,x.room,x.employeeCode,x.employee,x.team,x.region].join(" ").toLowerCase();
  return source.filter(x=>!query||searchable(x).includes(query))
    .filter(x=>!ownerQuery||String(x.ownerInfo||"").toLowerCase().includes(ownerQuery))
    .filter(x=>!useTeamFilter||!state.teamFilter||x.team===state.teamFilter)
    .filter(x=>!useRegionFilter||!state.regionFilter||x.region===state.regionFilter)
    .filter(x=>!state.statusFilter||x.dealType===state.statusFilter)
    .filter(x=>!usePaymentRouteFilter||!state.thuMoneyFilter||x.paymentRoute===state.thuMoneyFilter)
    .filter(x=>!useCollectionDateFilter||!state.collectionDateFilter||x.commissionDate===state.collectionDateFilter)
    .filter(x=>!state.gdtcMonthFilter||x.gdtcMonth===state.gdtcMonthFilter)
    .filter(x=>{
      if(!state.overdueFilter)return true;
      const notes=overdueNotes(x);
      if(state.overdueFilter==="gdtc")return notes.some(n=>n.includes("GDTC"));
      if(state.overdueFilter==="payment")return notes.some(n=>n.includes("thanh toán"));
      return true;
    });
}
function selectedPayrollMonth(){
  return selectedPeriodMonth();
}
function payrollForPerson(p){
  const month=selectedPayrollMonth();
  const m=employeeMonthMetrics(p,month);
  const depositRevenue=m.depositRevenue;
  const gdtcRevenue=m.gdtcRevenue;
  const paidGdtcRevenue=m.paidGdtcRevenue;
  const gdtcAfterVat=m.netRevenue;
  const kpiRevenue=personGdtcMonthKpiRevenue(p,month);
  const kpiBonus=kpiRevenue>=toNumber(kpiSettings.bonusThreshold)?toNumber(kpiSettings.bonusAmount):0;
  const salaryCoef=toNumber(p.salaryCoef||1);
  const revenueDeduction=toNumber(payrollDeductions[p.code]||0);
  const salaryAdvance=toNumber(payrollAdvances[p.code]||0);
  const paidGdtcAfterVat=Math.max(0,m.paidNetRevenue-revenueDeduction);
  const incomeBeforeAdvance=Math.max(0,Math.round(paidGdtcAfterVat*salaryCoef+kpiBonus));
  const incomeBeforeTax=Math.max(0,incomeBeforeAdvance-salaryAdvance);
  const tax=incomeBeforeTax>=5000000?Math.round(incomeBeforeTax*.1):0;
  const netIncome=incomeBeforeTax-tax;
  return {depositRevenue,gdtcRevenue,paidGdtcRevenue,gdtcAfterVat,paidGdtcAfterVat,revenueDeduction,salaryAdvance,incomeBeforeAdvance,kpiRevenue,kpiBonus,salaryCoef,incomeBeforeTax,tax,netIncome,deals:m.deals};
}
function addMonths(month,offset){
  const [year,monthIndex]=month.split("-").map(Number);
  const d=new Date(year,monthIndex-1+offset,1);
  return monthKey(d);
}
function kpiForPersonMonth(p,month){
  return personGdtcMonthKpiRevenue(p,month);
}
function coefPlan(coef){
  const value=toNumber(coef);
  const key=String(value).replace(/^0/,"");
  const rule=kpiSettings.raiseRules[key];
  const maintain=kpiSettings.maintainRules[key];
  if(rule)return {current:value,next:rule.next,threshold:toNumber(rule.threshold),months:rule.next?(value===.6&&toNumber(rule.next)===.7?HSL_06_TO_07_REVIEW_MONTHS:KPI_REVIEW_MONTHS):0,maintainThreshold:toNumber(maintain?.threshold),maintainMonths:KPI_REVIEW_MONTHS};
  return {current:value,next:"",threshold:0,months:0,maintainThreshold:toNumber(maintain?.threshold),maintainMonths:KPI_REVIEW_MONTHS};
}
function kpiWindowMonths(endMonth,count){
  return Array.from({length:count},(_,i)=>addMonths(endMonth,i-count+1));
}
function kpiWindowTotal(p,endMonth,count){
  return kpiWindowMonths(endMonth,count).reduce((sum,m)=>sum+kpiForPersonMonth(p,m),0);
}
function eligibleKpiWindow(p,threshold,count,startMonth=p.salaryCoefSince||monthFromDate(p.startDate),endMonth=selectedPayrollMonth()){
  if(!threshold||!count)return {qualified:false,total:0,months:[],endMonth};
  const months=kpiWindowMonths(endMonth,count);
  const eligibleMonths=months.filter(m=>m>=startMonth);
  const total=eligibleMonths.reduce((sum,month)=>sum+kpiForPersonMonth(p,month),0);
  return {qualified:eligibleMonths.length===count&&total>=threshold,total,months:eligibleMonths,endMonth};
}
function maintainReviewForPerson(p,plan){
  const months=kpiWindowMonths(selectedPayrollMonth(),plan.maintainMonths||2).filter(m=>m>=(p.salaryCoefSince||monthFromDate(p.startDate)));
  const total=months.reduce((sum,m)=>sum+kpiForPersonMonth(p,m),0);
  if(months.length!==(plan.maintainMonths||2))return {qualified:true,total,months,action:""};
  const coef=toNumber(p.salaryCoef);
  if(coef===.45&&total<10000000)return {qualified:false,total,months,action:"Không đạt KPI Cơ Bản, Đề xuất Nghỉ Việc"};
  if(coef===.5&&total<15000000)return {qualified:false,total,months,action:"Không đạt KPI duy trì, đề xuất về HSL 0.45",dropTo:.45};
  if(coef===.6&&total<20000000)return total>=10000000?{qualified:false,total,months,action:"Không đạt KPI duy trì, đề xuất về HSL 0.5",dropTo:.5}:{qualified:false,total,months,action:"Không đạt KPI cơ bản, đề xuất về HSL 0.45",dropTo:.45};
  if(coef===.7&&total<25000000)return total>=10000000?{qualified:false,total,months,action:"Không đạt KPI duy trì, đề xuất về HSL 0.5",dropTo:.5}:{qualified:false,total,months,action:"Không đạt KPI cơ bản, đề xuất về HSL 0.45",dropTo:.45};
  return {qualified:true,total,months,action:""};
}
function hrReviewForPerson(p){
  const plan=coefPlan(p.salaryCoef);
  const startMonth=p.salaryCoefSince||monthFromDate(p.startDate);
  const reviewEndMonth=plan.months?addMonths(startMonth,plan.months-1):selectedPayrollMonth();
  const basicMonths=kpiWindowMonths(selectedPayrollMonth(),toNumber(kpiSettings.basicFailMonths)).filter(m=>m>=startMonth);
  const basicTotal=basicMonths.length===toNumber(kpiSettings.basicFailMonths)?basicMonths.reduce((sum,m)=>sum+kpiForPersonMonth(p,m),0):0;
  const raise=eligibleKpiWindow(p,plan.threshold,plan.months,p.salaryCoefSince||monthFromDate(p.startDate));
  const maintain=maintainReviewForPerson(p,plan);
  const monthKpi=kpiForPersonMonth(p,selectedPayrollMonth());
  const currentKpi=raise.months.length?raise.total:kpiWindowTotal(p,selectedPayrollMonth(),Math.max(2,plan.months||2));
  const under10TwoMonths=basicMonths.length===toNumber(kpiSettings.basicFailMonths)&&basicTotal<toNumber(kpiSettings.basicFailThreshold);
  const canIncrease=!!plan.next&&raise.qualified;
  const action=canIncrease?`Đề xuất tăng hệ số ${fmtCoef(plan.current)} → ${fmtCoef(plan.next)}`:maintain.action||(under10TwoMonths&&toNumber(p.salaryCoef)===.45?"Không đạt KPI Cơ Bản, Đề xuất Nghỉ Việc":"Theo dõi tiếp");
  const tone=canIncrease?"gold":maintain.action||under10TwoMonths?"danger":"gray";
  const displayMonths=raise.months.length?raise.months:(plan.months?kpiWindowMonths(reviewEndMonth,plan.months):[]);
  return {...plan,monthKpi,currentKpi,maintainKpi:maintain.total,maintainMonths:maintain.months,maintainQualified:maintain.qualified,dropTo:maintain.dropTo,under10TwoMonths,canIncrease,nextCoef:plan.next,threshold:plan.threshold,months:plan.months,windowMonths:raise.months,displayMonths,basicMonths,action,tone,status:hrActions[p.code]||"Chờ duyệt"};
}
function filteredHrPeople(){
  return people.filter(p=>
    Object.values(p).join(" ").toLowerCase().includes(state.hrQuery.toLowerCase())&&
    (!state.hrTeam||p.team===state.hrTeam)&&
    (!state.hrRegion||p.region===state.hrRegion)&&
    (!state.hrCoef||String(p.salaryCoef)===String(state.hrCoef))&&
    (!state.hrEmploymentStatus||p.employmentStatus===state.hrEmploymentStatus)&&
    (!state.hrStatus||hrReviewForPerson(p).action===state.hrStatus)
  );
}
function hrCoefBuckets(){
  return [
    {key:"0.45",label:"0.45",values:[.45]},
    {key:"0.5",label:"0.5",values:[.5]},
    {key:"0.6",label:"0.6",values:[.6]},
    {key:"0.65-0.7",label:"0.65-0.7",values:[.65,.7]}
  ];
}
function hrCoefBucketKey(coef){
  const value=toNumber(coef);
  const bucket=hrCoefBuckets().find(item=>item.values.some(v=>v===value));
  return bucket?.key||String(value);
}
function isNoCodeEmploymentStatus(status){
  return sameCatalogValue(status,"Chưa mã")||normalizeCatalogKey(status)==="chua ma";
}
function isResignedEmploymentStatus(status){
  return sameCatalogValue(status,"Đã Nghỉ")||normalizeCatalogKey(status)==="da nghi";
}
function isActiveEmploymentStatus(status){
  return !isNoCodeEmploymentStatus(status)&&!isResignedEmploymentStatus(status);
}
function isWorkingEmploymentStatus(status){
  return sameCatalogValue(status,"Đang hoạt động")||normalizeCatalogKey(status)==="dang hoat dong";
}
function hasStatusChangeInMonth(p,month,predicate){
  return (p.statusHistory||[]).some(h=>String(h.month||monthFromDate(h.date||""))===month&&predicate(h));
}
function hrMonthMatches(dateValue){
  return monthFromDate(dateValue)===selectedPeriodMonth();
}
function hrRegionCoefSummary(){
  const buckets=hrCoefBuckets();
  const grouped=Object.values(people.reduce((a,p)=>{
    const key=p.region||"Chưa khu vực";
    a[key]??={region:key,total:0,coefs:Object.fromEntries(buckets.map(c=>[c.key,0]))};
    a[key].total+=1;
    const bucketKey=hrCoefBucketKey(p.salaryCoef);
    if(a[key].coefs[bucketKey]!==undefined)a[key].coefs[bucketKey]+=1;
    return a;
  },{})).sort((a,b)=>a.region.localeCompare(b.region,"vi"));
  return `<div class="hr-region-grid">${grouped.map(r=>`<div class="hr-region-card"><strong>${r.region}</strong><span>${r.total} nhân sự</span><div>${buckets.map(c=>`<small><b>${c.label}</b>${r.coefs[c.key]||0}</small>`).join("")}</div></div>`).join("")}</div>`;
}
function hrRegionCoefChart(){
  const buckets=hrCoefBuckets();
  const byRegion=Object.values(people.reduce((a,p)=>{
    const key=p.region||"Chưa khu vực";
    a[key]??={region:key,total:0,coefs:Object.fromEntries(buckets.map(c=>[c.key,0]))};
    a[key].total+=1;
    const bucketKey=hrCoefBucketKey(p.salaryCoef);
    if(a[key].coefs[bucketKey]!==undefined)a[key].coefs[bucketKey]+=1;
    return a;
  },{})).filter(r=>!sameCatalogValue(r.region,"CÔNG TY")).sort((a,b)=>b.total-a.total);
  const companyTotal={region:"Tổng công ty",total:people.filter(p=>!sameCatalogValue(p.region,"CÔNG TY")).length,coefs:Object.fromEntries(buckets.map(c=>[c.key,people.filter(p=>!sameCatalogValue(p.region,"CÔNG TY")&&c.values.includes(toNumber(p.salaryCoef))).length]))};
  const grouped=[companyTotal,...byRegion];
  return `<div class="panel hr-chart-panel"><div class="panel-head"><div><h3>Tình hình nhân sự từng khu vực theo hệ số lương</h3><div class="panel-sub">Tỷ lệ hệ số lương tính trên tổng nhân sự của từng khu vực</div></div></div><div class="hr-coef-chart">${grouped.map(r=>{const rowTotal=Math.max(1,r.total);return `<div class="hr-coef-row ${r.region==="Tổng công ty"?"company-total":""}"><div class="hr-coef-region"><strong>${r.region}</strong><span>${r.total} nhân sự</span></div><div class="hr-coef-bars">${buckets.map(c=>{const count=r.coefs[c.key]||0,pct=Math.round(count/rowTotal*1000)/10;return `<div class="hr-coef-bar"><span>HSL ${c.label}</span><div><i style="width:${count?pct:0}%"></i><em>${pct}%</em></div><strong>${count}</strong></div>`}).join("")}</div></div>`}).join("")}</div></div>`;
}
function hrRegionCoefRevenueChart(){
  const buckets=hrCoefBuckets();
  const payrollData=people.map(p=>({person:p,pay:payrollForPerson(p)}));
  const byRegion=Object.values(payrollData.reduce((a,{person,pay})=>{
    const key=person.region||"Chưa khu vực";
    a[key]??={region:key,total:0,coefs:Object.fromEntries(buckets.map(c=>[c.key,0]))};
    const revenue=toNumber(pay.paidGdtcAfterVat);
    a[key].total+=revenue;
    const bucketKey=hrCoefBucketKey(person.salaryCoef);
    if(a[key].coefs[bucketKey]!==undefined)a[key].coefs[bucketKey]+=revenue;
    return a;
  },{})).filter(r=>!sameCatalogValue(r.region,"CÔNG TY")).sort((a,b)=>b.total-a.total);
  const companyPayrollData=payrollData.filter(x=>!sameCatalogValue(x.person.region,"CÔNG TY"));
  const companyTotal={region:"Tổng công ty",total:companyPayrollData.reduce((sum,x)=>sum+toNumber(x.pay.paidGdtcAfterVat),0),coefs:Object.fromEntries(buckets.map(c=>[c.key,companyPayrollData.filter(x=>c.values.includes(toNumber(x.person.salaryCoef))).reduce((sum,x)=>sum+toNumber(x.pay.paidGdtcAfterVat),0)]))};
  const grouped=[companyTotal,...byRegion];
  return `<div class="panel hr-chart-panel hr-revenue-coef-panel"><div class="panel-head"><div><h3>Tình hình doanh thu đã thu từng khu vực theo hệ số lương</h3><div class="panel-sub">Doanh thu GDTC đã thu sau VAT theo kỳ ${periodShortLabel(selectedPayrollMonth())}, tỷ lệ tính trên tổng doanh thu đã thu từng khu vực</div></div></div><div class="hr-coef-chart">${grouped.map(r=>{const rowTotal=Math.max(1,r.total);return `<div class="hr-coef-row ${r.region==="Tổng công ty"?"company-total":""}"><div class="hr-coef-region"><strong>${r.region}</strong><span>${money(r.total)}</span></div><div class="hr-coef-bars">${buckets.map(c=>{const revenue=r.coefs[c.key]||0,pct=Math.round(revenue/rowTotal*1000)/10;return `<div class="hr-coef-bar revenue-bar"><span>HSL ${c.label}</span><div><i style="width:${revenue?pct:0}%"></i><em>${pct}%</em></div><strong>${revenue?money(revenue):"0 đ"}</strong></div>`}).join("")}</div></div>`}).join("")}</div></div>`;
}
function hrMovementChart(){
  const selectedMonth=selectedPeriodMonth();
  const activePeopleCount=people.filter(p=>isWorkingEmploymentStatus(p.employmentStatus)).length;
  const noCodePeopleCount=people.filter(p=>isNoCodeEmploymentStatus(p.employmentStatus)).length;
  const totalPeopleCount=activePeopleCount+noCodePeopleCount;
  const totalPeople=Math.max(1,totalPeopleCount);
  const salaryMovementCount=direction=>people.filter(p=>{
    const history=p.salaryHistory||[];
    const index=history.findIndex((h,i)=>h.month===selectedMonth&&i>0);
    if(index<1)return false;
    const previous=toNumber(history[index-1].coef),current=toNumber(history[index].coef);
    return direction==="up"?current>previous:current<previous;
  }).length;
  const codedThisMonth=people.filter(p=>
    p.code&&monthFromDate(p.codeAssignedDate)===selectedMonth&&
    hasStatusChangeInMonth(p,selectedMonth,h=>isNoCodeEmploymentStatus(h.from)&&isWorkingEmploymentStatus(h.to))
  ).length;
  const rows=[
    ["Tổng nhân sự",totalPeopleCount],
    ["Nhân sự đang hoạt động",activePeopleCount],
    ["Nhân sự mới",people.filter(p=>hrMonthMatches(p.startDate)).length],
    ["Nhân sự nghỉ",people.filter(p=>isResignedEmploymentStatus(p.employmentStatus)&&hrMonthMatches(p.resignedDate)).length],
    ["Tăng hệ số lương",salaryMovementCount("up")],
    ["Giảm hệ số lương",salaryMovementCount("down")],
    ["Được cấp mã NV",codedThisMonth],
    ["Chưa mã nhân viên",noCodePeopleCount]
  ];
  return `<div class="panel hr-chart-panel"><div class="panel-head"><div><h3>Biến động nhân sự trong tháng</h3><div class="panel-sub">Theo kỳ dữ liệu ${periodShortLabel(selectedPeriodMonth())}, tỷ lệ so với tổng nhân sự</div></div></div><div class="hr-movement-chart">${rows.map(([label,count])=>{const pct=Math.round(count/totalPeople*1000)/10;return `<div class="hr-movement-row"><span>${label}</span><div><i style="width:${count?pct:0}%"></i><em>${pct}%</em></div><strong>${count}</strong></div>`}).join("")}</div></div>`;
}
function compactPeriodRange(months){
  if(!months?.length)return "Chưa có";
  const years=[...new Set(months.map(m=>m.split("-")[0]))];
  if(years.length===1)return `Tháng ${months.map(m=>m.split("-")[1]).join("+")}/${years[0]}`;
  return months.map(periodLabel).join(" + ");
}
function catalogSelect(field,value,cls=""){
  const list=field==="team"?teamCatalog:regionCatalog;
  return `<select class="cell-input hr-field ${cls}" data-field="${field}" data-original="${value||""}">${list.map(o=>`<option value="${o}" ${value===o?"selected":""}>${o}</option>`).join("")}</select>`;
}
function catalogOptions(list,value=""){
  return `<option value="">Chọn</option>${list.map(o=>`<option value="${o}" ${value===o?"selected":""}>${o}</option>`).join("")}`;
}
function personByCodeOrName(value){
  const key=normalizeCatalogKey(value);
  return people.find(p=>normalizeCatalogKey(p.code)===key||normalizeCatalogKey(p.name)===key);
}
function managerPersonLabel(value){
  const person=personByCodeOrName(value);
  if(person)return `${person.code} - ${person.name}`;
  return value||"Chưa gắn";
}
function managerPersonName(value){
  const person=personByCodeOrName(value);
  if(person)return person.name;
  return value||"Chưa gắn";
}

function managerSalarySettingsPanel(){
  const pg=paginateRows("settings.managerSalary",managerSalarySettings.rules||[]);
  const rows=pg.items.map((r,i)=>`<tr><td><strong>${pg.start+i+1}</strong></td><td><input class="cell-input num manager-salary-setting money-setting" data-index="${pg.start+i}" data-field="from" value="${plainNumber(r.from)}"></td><td><input class="cell-input num manager-salary-setting money-setting" data-index="${pg.start+i}" data-field="baseSalary" value="${plainNumber(r.baseSalary)}"></td><td><input class="cell-input num manager-salary-setting" data-index="${pg.start+i}" data-field="kpiRate" value="${Math.round(toNumber(r.kpiRate)*1000)/10}"></td><td class="money">${money(Math.max(0,Math.round(toNumber(r.from)*toNumber(r.kpiRate)-toNumber(r.baseSalary))))}</td></tr>`).join("");
  return `<div class="panel settings-raise-panel manager-salary-settings-panel"><div class="panel-head"><div><h3>Cài đặt lương quản lý team</h3><div class="panel-sub">Tính theo Doanh thu GDTC đã thu. Lương KPI = Doanh thu đã thu x tỷ lệ KPI - lương cơ bản.</div></div></div><div class="table-wrap settings-table-wrap"><table class="data-table settings-table manager-salary-table"><thead><tr><th>STT</th><th>Doanh thu từ</th><th>Lương cơ bản</th><th>Tỷ lệ KPI (%)</th><th>Lương chấm KPI tại mốc</th></tr></thead><tbody>${rows}</tbody></table></div>${paginationBar("settings.managerSalary",pg)}</div>`;
}

function hrCatalogSettings(){
  const managerOptions=people.map(p=>`<option value="${p.code}">${p.name} · ${p.team||"-"} · ${p.region||"-"}</option>`).join("");
  const teamRows=teamCatalog.map(t=>{
    const count=people.filter(p=>p.team===t).length;
    const managerValue=teamManagerMap[t]||"";
    return `<div class="team-setting-row"><div class="team-setting-name"><strong>${t}</strong><span>${count} nhân sự</span></div><input class="cell-input team-manager-setting" data-team="${t}" data-original="${managerValue}" list="managerPeopleList" placeholder="Mã NV hoặc tên" value="${managerValue}"><select class="cell-input team-region-setting" data-team="${t}">${regionCatalog.map(r=>`<option value="${r}" ${teamRegionMap[t]===r?"selected":""}>${r}</option>`).join("")}</select><button class="btn ghost catalog-remove" data-type="team" data-value="${t}">Xóa</button></div>`;
  }).join("");
  const regionRows=regionCatalog.map(r=>{
    const ownerValue=regionOwnerMap[r]||"";
    return `<div class="region-setting-row"><strong>${r}</strong><input class="cell-input region-owner-setting" data-region="${r}" data-original="${ownerValue}" list="managerPeopleList" placeholder="Mã NV hoặc tên" value="${ownerValue}"><span class="region-owner-code">${managerPersonName(ownerValue)}</span><button class="btn ghost catalog-remove" data-type="region" data-value="${r}">Xóa</button></div>`;
  }).join("");
  const coefKeys=[...new Set([...Object.keys(kpiSettings.raiseRules),...Object.keys(kpiSettings.maintainRules)])].sort((a,b)=>toNumber(a)-toNumber(b));
  const raiseRows=coefKeys.map(coef=>{const rule=kpiSettings.raiseRules[coef]||{next:"",threshold:0,months:""};const maintain=kpiSettings.maintainRules[coef]||{threshold:0,months:2};const raiseMonths=rule.next?(toNumber(coef)===.6&&toNumber(rule.next)===.7?HSL_06_TO_07_REVIEW_MONTHS:KPI_REVIEW_MONTHS):0;return `<tr><td><strong>${fmtCoef(coef)}</strong></td><td><strong>${rule.next?fmtCoef(rule.next):"-"}</strong></td><td>${rule.next?`<input class="cell-input num kpi-setting money-setting" data-setting="raiseRules.${coef}.threshold" value="${plainNumber(rule.threshold)}">`:"-"}</td><td><input class="cell-input num kpi-setting money-setting" data-setting="maintainRules.${coef}.threshold" value="${plainNumber(maintain.threshold)}"></td><td>${raiseMonths?`${raiseMonths} tháng`:"-"}</td><td>${KPI_REVIEW_MONTHS} tháng</td></tr>`}).join("");
  return `<div class="section-title settings-title"><div><h2>Cài đặt Team, Khu vực & KPI</h2><p>Danh mục dùng cho form nhân sự, theo dõi lương và các điều kiện KPI</p></div></div><datalist id="managerPeopleList">${managerOptions}</datalist><div class="settings-layout"><div class="panel settings-team-panel"><div class="panel-head settings-panel-head"><div><h3>Quản Lý Team</h3><div class="panel-sub">Gắn mã nhân viên quản lý team và chọn khu vực mặc định cho team</div></div><div class="catalog-add compact"><input id="newTeamName" placeholder="Thêm team"><button class="btn ghost" id="addTeamCatalog">Thêm</button></div></div><div class="team-setting-head"><span>Team</span><span>Mã NV / Tên</span><span>Khu vực</span><span></span></div><div class="team-setting-list">${teamRows}</div></div><div class="settings-side"><div class="panel settings-compact-panel"><div class="panel-head"><div><h3>Khu vực</h3><div class="panel-sub">Danh mục khu vực, mã nhân viên và người phụ trách</div></div></div><div class="region-setting-head"><span>Khu vực</span><span>Mã NV / Tên</span><span>Người phụ trách</span><span></span></div><div class="region-setting-list">${regionRows}</div><div class="catalog-add compact wide"><input id="newRegionName" placeholder="Thêm khu vực"><button class="btn ghost" id="addRegionCatalog">Thêm</button></div></div><div class="panel settings-compact-panel"><div class="panel-head"><div><h3>KPI thưởng lương</h3><div class="panel-sub">Xét theo doanh thu KPI từng tháng</div></div></div><div class="settings-form settings-form-compact settings-form-2"><label>Doanh thu đạt thưởng<input class="kpi-setting money-setting" data-setting="bonusThreshold" value="${plainNumber(kpiSettings.bonusThreshold)}"></label><label>Số tiền thưởng<input class="kpi-setting money-setting" data-setting="bonusAmount" value="${plainNumber(kpiSettings.bonusAmount)}"></label></div></div></div></div>${managerSalarySettingsPanel()}<div class="panel settings-raise-panel"><div class="panel-head"><div><h3>KPI lên hệ số lương</h3><div class="panel-sub">Doanh thu KPI là KPI phấn đấu để tăng HSL, KPI duy trì là ngưỡng giữ hệ số hiện tại</div></div></div><div class="table-wrap settings-table-wrap"><table class="data-table settings-table raise-setting-table"><thead><tr><th>HSL hiện tại</th><th>HSL phấn đấu</th><th>Doanh thu KPI</th><th>KPI duy trì</th><th>Tháng tăng</th><th>Tháng duy trì</th></tr></thead><tbody>${raiseRows}</tbody></table></div></div>`;
}
function hrOverviewPage(){
  const overview=overviewExportData();
  const teamRevenueTable=state.role==="hr"?renderOverviewCombinedTable(overview.combinedRows):"";
  return hero()+`<div class="hr-dashboard-grid">${hrRegionCoefChart()}${hrMovementChart()}</div>`+hrRegionCoefRevenueChart()+teamRevenueTable+renderRankingTable(overview.rankingRows);
}
function payrollFilterPeople(data=scopedPeople()){
  const query=state.payrollCodes.trim().toLowerCase();
  const terms=state.payrollCodes.split(/[,\s]+/).map(x=>x.trim().toLowerCase()).filter(Boolean);
  return data.filter(p=>
    (!query||`${p.code} ${p.name}`.toLowerCase().includes(query)||terms.some(term=>`${p.code} ${p.name}`.toLowerCase().includes(term)))&&
    (!state.payrollTeam||sameCatalogValue(p.team,state.payrollTeam))&&
    (!state.payrollRegion||sameCatalogValue(p.region,state.payrollRegion))&&
    (!state.payrollStatusFilter||payrollStatusForPerson(p)===state.payrollStatusFilter)
  );
}
function isClosedPayrollStatus(status){
  return status==="Đã chốt lương"||status==="Đã thanh toán lương";
}
function payrollStatusForPerson(p,month=selectedPayrollMonth()){
  return payrollMonthStatus[month]||payrollStatus[p.code]||"Chưa chốt";
}
function isPayrollMonthLocked(month=selectedPayrollMonth()){
  if(payrollMonthStatus[month])return isClosedPayrollStatus(payrollMonthStatus[month]);
  const codes=new Set(transactions.filter(tx=>displayPeriodMonth(tx)===month||tx.gdtcMonth===month).map(tx=>tx.employeeCode).filter(Boolean));
  return people.some(p=>(!codes.size||codes.has(p.code))&&isClosedPayrollStatus(payrollStatus[p.code]||"Chưa chốt"));
}
function isTransactionLocked(tx){
  return isPayrollMonthLocked(displayPeriodMonth(tx)||tx.gdtcMonth||selectedPeriodMonth());
}
function setPayrollStatus(status){
  const targets=payrollFilterPeople();
  payrollMonthStatus[selectedPayrollMonth()]=status;
  targets.forEach(p=>payrollStatus[p.code]=status);
  saveAppData();
  render();
  showToast(`Đã cập nhật ${targets.length} nhân sự sang "${status}"`);
}
const exportMoney=n=>Math.round(toNumber(n||0));
const excelEscape=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function tableToExcelHtml(title,headers,rows){
  return `<h2>${excelEscape(title)}</h2><table border="1"><thead><tr>${headers.map(h=>`<th>${excelEscape(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${excelEscape(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table><br>`;
}
function downloadExcel(filename,sections){
  if(["employee","teamManager"].includes(state.role)){showToast("Vai trò hiện tại không được xuất file Excel");return}
  const html=`<html><head><meta charset="utf-8"></head><body>${sections.join("")}</body></html>`;
  const blob=new Blob([html],{type:"application/vnd.ms-excel;charset=utf-8"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function downloadBlob(filename,blob){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function base64ToArrayBuffer(base64){
  const binary=atob(base64);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  return bytes.buffer;
}
function stripVietnamese(value){
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D");
}
function payrollBankContent(){
  const month=Number(selectedPayrollMonth().slice(5));
  return `Chi luong CTV dot 1 thang ${month}`;
}
function payrollBankPaymentDateText(){
  const [year,month]=selectedPayrollMonth().split("-").map(Number);
  return `20/${String(month).padStart(2,"0")}/${year}`;
}
function payrollBankTitle(sheetName){
  const suffix=sheetName==="Danh sach CCCD&TNCN"?".":"";
  return `DANH SÁCH CHI LƯƠNG\nSALARY PAYMENT LIST\nTên công ty: CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ MQHOUSE GROUP\nTài khoản chuyển: 20064111\nNgày chi lương: ${payrollBankPaymentDateText()}${suffix}`;
}
function cloneCell(cell){
  return cell?JSON.parse(JSON.stringify(cell)):undefined;
}
function sheetCellAddress(r,c){
  return XLSX.utils.encode_cell({r,c});
}
function sheetCellValueType(value,asText=false){
  if(value===""||value===null||value===undefined)return "z";
  return !asText&&typeof value==="number"?"n":"s";
}
function writeSheetCell(ws,r,c,value,templateCell,asText=false){
  const address=sheetCellAddress(r,c);
  const base=cloneCell(templateCell)||{};
  if(value===""||value===null||value===undefined){
    ws[address]={...base,t:"z"};
    delete ws[address].v;
    delete ws[address].w;
    return;
  }
  ws[address]={...base,t:sheetCellValueType(value,asText),v:asText?String(value):value};
  delete ws[address].w;
  if(asText)ws[address].z="@";
}
function clearWorksheetRect(ws,startRow,endRow,startCol,endCol){
  for(let r=startRow;r<=endRow;r++){
    for(let c=startCol;c<=endCol;c++)delete ws[sheetCellAddress(r,c)];
  }
}
function worksheetRows(ws){
  const ref=XLSX.utils.decode_range(ws["!ref"]||"A1:A1");
  return XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:""}).slice(0,ref.e.r+1);
}
function findNoteStartRow(ws){
  const rows=worksheetRows(ws);
  const index=rows.findIndex(row=>String(row[0]||"").trim().startsWith("Lưu ý/Notes"));
  return index>=0?index:rows.length;
}
function captureSheetRows(ws,startRow,endRow){
  const ref=XLSX.utils.decode_range(ws["!ref"]||"A1:A1");
  const rows=[];
  for(let r=startRow;r<=endRow;r++){
    const cells=[];
    for(let c=0;c<=ref.e.c;c++)cells.push(cloneCell(ws[sheetCellAddress(r,c)]));
    rows.push(cells);
  }
  return rows;
}
function writeCapturedRows(ws,rows,startRow){
  rows.forEach((row,rowIndex)=>{
    row.forEach((cell,c)=>{
      const address=sheetCellAddress(startRow+rowIndex,c);
      if(cell)ws[address]=cloneCell(cell);
    });
  });
}
function remapFooterMerges(ws,oldNoteStart,newNoteStart){
  const offset=newNoteStart-oldNoteStart;
  ws["!merges"]=(ws["!merges"]||[]).filter(m=>m.s.r<oldNoteStart).concat((ws["!merges"]||[])
    .filter(m=>m.s.r>=oldNoteStart)
    .map(m=>({s:{r:m.s.r+offset,c:m.s.c},e:{r:m.e.r+offset,c:m.e.c}})));
}
function insertWorksheetColumn(ws,colIndex){
  const ref=XLSX.utils.decode_range(ws["!ref"]||"A1:A1");
  for(let r=ref.s.r;r<=ref.e.r;r++){
    for(let c=ref.e.c;c>=colIndex;c--){
      const from=sheetCellAddress(r,c),to=sheetCellAddress(r,c+1);
      if(ws[from])ws[to]=ws[from];
      else delete ws[to];
    }
  }
  (ws["!merges"]||[]).forEach(m=>{
    if(m.s.c>=colIndex){m.s.c++;m.e.c++}
    else if(m.e.c>=colIndex)m.e.c++;
  });
  if(ws["!cols"])ws["!cols"].splice(colIndex,0,JSON.parse(JSON.stringify(ws["!cols"][colIndex-1]||{})));
  ref.e.c++;
  ws["!ref"]=XLSX.utils.encode_range(ref);
}
function writePayrollBankSheet(ws,rows,columns,options={}){
  const noteStart=findNoteStartRow(ws);
  const ref=XLSX.utils.decode_range(ws["!ref"]||"A1:A1");
  const titleCell=cloneCell(ws["A1"]);
  const headerTemplate=columns.map((_,c)=>cloneCell(ws[sheetCellAddress(2,c)]));
  const footerRows=captureSheetRows(ws,noteStart,ref.e.r);
  const dataTemplate=columns.map((_,c)=>cloneCell(ws[sheetCellAddress(3,c)]));
  const blankTemplate=columns.map((_,c)=>cloneCell(ws[sheetCellAddress(noteStart-1,c)]));
  clearWorksheetRect(ws,0,Math.max(ref.e.r,noteStart+rows.length+footerRows.length+3),0,Math.max(ref.e.c,columns.length-1));
  ws["A1"]=titleCell||{t:"s"};
  ws["A1"].t="s";
  ws["A1"].v=payrollBankTitle(options.sheetName||"");
  delete ws["A1"].w;
  columns.forEach((col,c)=>writeSheetCell(ws,2,c,col.label,headerTemplate[c],true));
  rows.forEach((row,rowIndex)=>{
    columns.forEach((col,c)=>writeSheetCell(ws,3+rowIndex,c,row[col.key]??"",dataTemplate[c],col.text));
  });
  const blankRow=3+rows.length;
  columns.forEach((_,c)=>writeSheetCell(ws,blankRow,c,"",blankTemplate[c],true));
  const newNoteStart=blankRow+1;
  writeCapturedRows(ws,footerRows,newNoteStart);
  remapFooterMerges(ws,noteStart,newNoteStart);
  ws["!ref"]=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:newNoteStart+footerRows.length-1,c:columns.length-1}});
}
function bankPayrollRows(){
  return payrollFilterPeople(scopedPeople())
    .map(p=>({person:p,pay:payrollForPerson(p)}))
    .filter(({pay})=>toNumber(pay.incomeBeforeTax)>0)
    .map(({person,pay},index)=>({
      stt:index+1,
      code:person.code||"",
      citizenId:person.citizenId||"",
      content:payrollBankContent(),
      beneficiaryName:stripVietnamese(person.name).toUpperCase(),
      fullName:person.name||"",
      tax:exportMoney(pay.tax),
      amount:exportMoney(pay.netIncome),
      account:person.bankAccount||"",
      bank:person.bank||"VietinBank",
      note:""
    }));
}
function exportBankPayrollExcel(){
  if(["employee","teamManager"].includes(state.role)){showToast("Vai trò hiện tại không được xuất file ngân hàng");return}
  if(!window.XLSX){showToast("Chưa tải được thư viện Excel");return}
  if(!window.VIETINBANK_PAYROLL_TEMPLATE_BASE64){showToast("Chưa tìm thấy mẫu lương ngân hàng");return}
  const rows=bankPayrollRows();
  if(!rows.length){showToast("Không có sale có thu nhập tháng để xuất file ngân hàng");return}
  const wb=XLSX.read(base64ToArrayBuffer(window.VIETINBANK_PAYROLL_TEMPLATE_BASE64),{type:"array",cellStyles:true});
  if(wb.Sheets.Info){
    delete wb.Sheets.Info;
    wb.SheetNames=wb.SheetNames.filter(name=>name!=="Info");
  }
  const listSheet=wb.Sheets["Danh sach"];
  const taxSheet=wb.Sheets["Danh sach CCCD&TNCN"];
  if(!listSheet||!taxSheet){showToast("Mẫu VietinBank thiếu sheet bắt buộc");return}
  writePayrollBankSheet(listSheet,rows,[
    {key:"stt",label:"STT"},{key:"code",label:"Mã nhân viên/\nStaff Code",text:true},{key:"content",label:"Nội dung tùy chọn/\nContent",text:true},{key:"beneficiaryName",label:"Tên người thụ hưởng/\nName of Beneficiary \n(*)",text:true},
    {key:"amount",label:"Số tiền/\nAmount\n(*)"},{key:"account",label:"Tài khoản hưởng/\nBeneficiary Account\n(*)",text:true},{key:"bank",label:"Tên chi nhánh Ngân hàng thụ hưởng/\nBeneficiary Bank\n(*)",text:true},{key:"note",label:"Ghi chú/\nNote",text:true}
  ],{sheetName:"Danh sach"});
  insertWorksheetColumn(taxSheet,5);
  writePayrollBankSheet(taxSheet,rows,[
    {key:"stt",label:"STT"},{key:"code",label:"Mã nhân viên/\nStaff Code",text:true},{key:"citizenId",label:"CCCD",text:true},{key:"content",label:"Nội dung tùy chọn/\nContent",text:true},
    {key:"beneficiaryName",label:"Tên người thụ hưởng/\nName of Beneficiary \n(*)",text:true},{key:"fullName",label:"Tên có dấu đầy đủ",text:true},{key:"tax",label:"Thuế TNCN đã trừ"},{key:"amount",label:"Số tiền/\nAmount\n(*)"},
    {key:"account",label:"Tài khoản hưởng/\nBeneficiary Account\n(*)",text:true},{key:"bank",label:"Tên chi nhánh Ngân hàng thụ hưởng/\nBeneficiary Bank\n(*)",text:true},{key:"note",label:"Ghi chú/\nNote",text:true}
  ],{sheetName:"Danh sach CCCD&TNCN"});
  const output=XLSX.write(wb,{bookType:"xls",type:"array",cellStyles:true});
  downloadBlob(`file-luong-ngan-hang-vietinbank-${selectedPayrollMonth()}.xls`,new Blob([output],{type:"application/vnd.ms-excel"}));
  showToast(`Đã xuất file lương ngân hàng cho ${rows.length} sale có thu nhập`);
}
function combinedOverviewRows(peopleRows,txRows,payrollRows,kpiRows=txRows){
  const groups={};
  peopleRows.forEach(person=>{
    const key=`${person.region||"Chưa phân loại"}|${person.team||"Chưa phân loại"}`;
    groups[key]??={region:person.region||"Chưa phân loại",team:person.team||"Chưa phân loại",deposit:0,gdtc:0,paid:0,kpi:0,income:0,count:0,dealCount:0};
    groups[key].count+=1;
  });
  txRows.forEach(tx=>{
    const key=`${tx.region||"Chưa phân loại"}|${tx.team||"Chưa phân loại"}`;
    groups[key]??={region:tx.region||"Chưa phân loại",team:tx.team||"Chưa phân loại",deposit:0,gdtc:0,paid:0,kpi:0,income:0,count:0,dealCount:0};
    const metrics=transactionMetrics([tx]);
    groups[key].dealCount+=metrics.dealCount;
    groups[key].deposit+=metrics.depositRevenue;
    groups[key].gdtc+=metrics.netRevenue;
    groups[key].paid+=metrics.paidNetRevenue;
  });
  kpiRows.forEach(tx=>{
    const key=`${tx.region||"Chưa phân loại"}|${tx.team||"Chưa phân loại"}`;
    groups[key]??={region:tx.region||"Chưa phân loại",team:tx.team||"Chưa phân loại",deposit:0,gdtc:0,paid:0,kpi:0,income:0,count:0,dealCount:0};
    groups[key].kpi+=gdtcMonthKpiRevenue([tx]);
  });
  payrollRows.forEach(({person,pay})=>{
    const key=`${person.region||"Chưa phân loại"}|${person.team||"Chưa phân loại"}`;
    groups[key]??={region:person.region||"Chưa phân loại",team:person.team||"Chưa phân loại",deposit:0,gdtc:0,paid:0,kpi:0,income:0,count:0,dealCount:0};
    groups[key].income+=pay.incomeBeforeTax;
  });
  return sortOverviewRows(Object.values(groups));
}
function sortOverviewRows(rows){
  const regionTotals=rows.reduce((a,r)=>{
    a[r.region]=(a[r.region]||0)+toNumber(r.paid);
    return a;
  },{});
  return [...rows].sort((a,b)=>
    (regionTotals[b.region]||0)-(regionTotals[a.region]||0)||
    b.paid-a.paid||
    String(a.region).localeCompare(String(b.region),"vi")||
    String(a.team).localeCompare(String(b.team),"vi")
  );
}
function useOverviewRegionFilter(){
  return state.role!=="teamManager";
}
function overviewMatchesFilter(row){
  return (!useOverviewRegionFilter()||!state.overviewRegionFilter||row.region===state.overviewRegionFilter)&&
    (!state.overviewTeamFilter||row.team===state.overviewTeamFilter);
}
function overviewFilterPeople(rows){
  return rows.filter(overviewMatchesFilter);
}
function overviewFilterTransactions(rows){
  return rows.filter(tx=>
    (!useOverviewRegionFilter()||!state.overviewRegionFilter||tx.region===state.overviewRegionFilter)&&
    (!state.overviewTeamFilter||tx.team===state.overviewTeamFilter)
  );
}
function overviewExportData(){
  const peopleRows=overviewFilterPeople(scopedPeople());
  const tx=overviewFilterTransactions(scopedTransactions());
  const kpiTx=overviewFilterTransactions(scopedAllTransactions()).filter(x=>x.gdtcMonth===selectedPeriodMonth());
  const payrollData=peopleRows.map(p=>({person:p,pay:payrollForPerson(p)}));
  const metrics=transactionMetrics(tx);
  const sums={deposit:metrics.depositRevenue,gdtc:metrics.netRevenue,paid:metrics.paidNetRevenue};
  const kpi=gdtcMonthKpiRevenue(kpiTx);
  const income=payrollData.reduce((sum,x)=>sum+x.pay.incomeBeforeTax,0);
  const combinedRows=combinedOverviewRows(peopleRows,tx,payrollData,kpiTx);
  const rankedPeople=payrollData.map(x=>({...x,kpi:personGdtcMonthKpiRevenue(x.person)})).sort((a,b)=>b.kpi-a.kpi).map((x,i)=>({rank:i+1,name:x.person.name,code:x.person.code,team:x.person.team,region:x.person.region,kpi:x.kpi}));
  const topInGroup=field=>Object.values(rankedPeople.reduce((a,p)=>{const key=p[field]||"Chưa phân loại";if(!a[key]||p.kpi>a[key].kpi)a[key]={...p,group:key};return a},{})).sort((a,b)=>b.kpi-a.kpi);
  const rankingRows=[
    ...rankedPeople.slice(0,3).map((p,i)=>({...p,type:"Top công ty",rankLabel:i+1})),
    ...topInGroup("team").map(p=>({...p,type:`Top team ${p.group}`,rankLabel:1})),
    ...topInGroup("region").map(p=>({...p,type:`Top khu vực ${p.group}`,rankLabel:1}))
  ];
  return {sums,kpi,income,combinedRows,rankingRows};
}
function renderOverviewCombinedTable(combinedRows){
  const hideRegion=state.role==="teamManager";
  const regions=[...new Set(combinedRows.map(r=>r.region).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const teams=[...new Set(combinedRows.filter(r=>!state.overviewRegionFilter||r.region===state.overviewRegionFilter).map(r=>r.team).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const rows=combinedRows.filter(r=>
    (!state.overviewRegionFilter||r.region===state.overviewRegionFilter)&&
    (!state.overviewTeamFilter||r.team===state.overviewTeamFilter)
  );
  const pg=paginateRows("dashboard.overview",rows);
  const select=(id,label,value,options)=>`<label class="filter-field"><span>${label}</span><select id="${id}"><option value="">Tất cả</option>${options.map(o=>`<option value="${o}" ${value===o?"selected":""}>${o}</option>`).join("")}</select></label>`;
  const filters=`<div class="overview-table-filters">${hideRegion?"":select("overviewRegionFilter","Khu vực",state.overviewRegionFilter,regions)}${select("overviewTeamFilter","Team",state.overviewTeamFilter,teams)}<button class="btn ghost" id="clearOverviewFilters">Xóa lọc</button></div>`;
  const empty=hideRegion?`<tr><td colspan="6" class="muted">Không có dữ liệu theo bộ lọc</td></tr>`:`<tr><td colspan="9" class="muted">Không có dữ liệu theo bộ lọc</td></tr>`;
  if(hideRegion)return `<div class="panel rank-panel"><div class="panel-head overview-table-head"><div><h3>BẢNG TỔNG QUAN DOANH THU THEO TEAM</h3><div class="panel-sub">Gộp theo team, số liệu doanh thu sau VAT</div></div>${filters}</div><table class="rank-table overview-combined-table"><thead><tr><th>Team</th><th>Tổng giao dịch</th><th>Doanh thu cọc</th><th>Doanh thu GDTC</th><th>Doanh thu KPI</th><th>Doanh thu GDTC đã thu</th></tr></thead><tbody>${pg.items.length?pg.items.map(r=>`<tr><td><strong>${r.team}</strong><div class="muted">${r.count} sale</div></td><td><strong>${formatDealCount(r.dealCount)}</strong></td><td>${money(r.deposit)}</td><td>${money(r.gdtc)}</td><td>${money(r.kpi)}</td><td>${money(r.paid)}</td></tr>`).join(""):empty}</tbody></table>${paginationBar("dashboard.overview",pg)}</div>`;
  return `<div class="panel rank-panel"><div class="panel-head overview-table-head"><div><h3>BẢNG TỔNG QUAN DOANH THU THEO TEAM - KHU VỰC</h3><div class="panel-sub">Gộp theo khu vực và team, số liệu doanh thu sau VAT</div></div>${filters}</div><table class="rank-table overview-combined-table"><thead><tr><th>Khu vực</th><th>Team</th><th>Tổng giao dịch</th><th>Doanh thu cọc</th><th>Doanh thu GDTC</th><th>Doanh thu KPI</th><th>Doanh thu GDTC đã thu</th><th>Thu nhập</th><th>% thu nhập sale</th></tr></thead><tbody>${pg.items.length?pg.items.map(r=>`<tr><td><strong>${r.region}</strong></td><td><strong>${r.team}</strong><div class="muted">${r.count} sale</div></td><td><strong>${formatDealCount(r.dealCount)}</strong></td><td>${money(r.deposit)}</td><td>${money(r.gdtc)}</td><td>${money(r.kpi)}</td><td>${money(r.paid)}</td><td>${money(r.income)}</td><td>${r.paid?Math.round(r.income/r.paid*1000)/10:0}%</td></tr>`).join(""):empty}</tbody></table>${paginationBar("dashboard.overview",pg)}</div>`;
}
function renderDistrictRevenueTable(tx){
  const rows=Object.values(tx.reduce((a,x)=>{
    const key=x.district||"Chưa phân loại";
    a[key]??={district:key,dealCount:0,deposit:0,gdtc:0,kpi:0,paid:0};
    const metrics=transactionMetrics([x]);
    a[key].dealCount+=metrics.dealCount;
    a[key].deposit+=metrics.depositRevenue;
    a[key].gdtc+=metrics.netRevenue;
    a[key].kpi+=gdtcMonthKpiRevenue([x]);
    a[key].paid+=metrics.paidNetRevenue;
    return a;
  },{})).sort((a,b)=>b.kpi-a.kpi);
  const totalKpi=rows.reduce((sum,r)=>sum+r.kpi,0);
  const body=rows.length?rows.map(r=>{
    const pct=totalKpi?Math.round(r.kpi/totalKpi*1000)/10:0;
    return `<tr><td><strong>${r.district}</strong></td><td><strong>${formatDealCount(r.dealCount)}</strong></td><td>${money(r.deposit)}</td><td>${money(r.gdtc)}</td><td>${money(r.kpi)}</td><td>${money(r.paid)}</td><td><strong>${pct}%</strong></td></tr>`;
  }).join(""):`<tr><td colspan="7" class="muted">Chưa có dữ liệu doanh thu theo quận trong kỳ</td></tr>`;
  return `<div class="panel rank-panel district-revenue-panel"><div class="panel-head"><div><h3>Bảng Doanh Thu Theo Quận</h3><div class="panel-sub">Tỷ lệ % tính trên tổng Doanh thu KPI trong phạm vi đang xem</div></div></div><table class="rank-table overview-combined-table"><thead><tr><th>Quận</th><th>Tổng giao dịch</th><th>Doanh thu cọc</th><th>Doanh thu GDTC</th><th>Doanh thu KPI</th><th>GDTC đã thu</th><th>Tỷ lệ %</th></tr></thead><tbody>${body}</tbody></table></div>`;
}
function renderDirectorDistrictRevenueTable(tx,kpiTx=tx){
  const groups=tx.reduce((a,x)=>{
    const key=x.district||"Chưa phân loại";
    a[key]??={district:key,dealCount:0,deposit:0,gdtc:0,kpi:0,paid:0};
    const metrics=transactionMetrics([x]);
    a[key].dealCount+=metrics.dealCount;
    a[key].deposit+=metrics.depositRevenue;
    a[key].gdtc+=metrics.netRevenue;
    a[key].paid+=metrics.paidNetRevenue;
    return a;
  },{});
  kpiTx.forEach(x=>{
    const key=x.district||"Chưa phân loại";
    groups[key]??={district:key,dealCount:0,deposit:0,gdtc:0,kpi:0,paid:0};
    groups[key].kpi+=gdtcMonthKpiRevenue([x]);
  });
  const rowList=Object.values(groups).sort((a,b)=>b.kpi-a.kpi);
  const pg=paginateRows("dashboard.district",rowList);
  const totals=rowList.reduce((sum,r)=>{
    sum.deposit+=r.deposit;
    sum.gdtc+=r.gdtc;
    sum.kpi+=r.kpi;
    sum.paid+=r.paid;
    return sum;
  },{deposit:0,gdtc:0,kpi:0,paid:0});
  const revenueCell=(value,total)=>`<div class="district-money"><strong>${money(value)}</strong><span>${total?Math.round(value/total*1000)/10:0}%</span></div>`;
  const body=pg.items.length?pg.items.map(r=>`<tr><td><strong>${r.district}</strong></td><td><strong>${formatDealCount(r.dealCount)}</strong></td><td>${revenueCell(r.deposit,totals.deposit)}</td><td>${revenueCell(r.gdtc,totals.gdtc)}</td><td>${revenueCell(r.kpi,totals.kpi)}</td><td>${revenueCell(r.paid,totals.paid)}</td></tr>`).join(""):`<tr><td colspan="6" class="muted">Chưa có dữ liệu doanh thu theo quận trong kỳ</td></tr>`;
  return `<div class="panel rank-panel district-revenue-panel"><div class="panel-head"><div><h3>Bảng Doanh Thu Theo Quận</h3><div class="panel-sub">Mỗi cột doanh thu hiển thị tỷ lệ % của quận trên tổng cùng loại doanh thu</div></div></div><table class="rank-table overview-combined-table"><thead><tr><th>Quận</th><th>Tổng giao dịch</th><th>Doanh thu cọc</th><th>Doanh thu GDTC</th><th>Doanh thu KPI</th><th>GDTC đã thu</th></tr></thead><tbody>${body}</tbody></table>${paginationBar("dashboard.district",pg)}</div>`;
}
function renderCollectionTracking(tx){
  const collected=tx.filter(isCommissionCollected);
  const total=collected.reduce((sum,x)=>sum+toNumber(x.gdtcRevenue),0);
  const groupRows=(field,emptyLabel)=>Object.values(collected.reduce((a,x)=>{
    const key=x[field]||emptyLabel;
    a[key]??={label:key,total:0,count:0};
    a[key].total+=toNumber(x.gdtcRevenue);
    a[key].count+=1;
    return a;
  },{}));
  const byDate=groupRows("commissionDate","Chưa ngày thu").sort((a,b)=>a.label.localeCompare(b.label));
  const byRoute=groupRows("paymentRoute","Chưa nguồn thu").sort((a,b)=>b.total-a.total);
  const datePg=paginateRows("dashboard.collection",byDate);
  const routePg=paginateRows("dashboard.collection.route",byRoute);
  const renderRows=rows=>rows.length?rows.map(r=>{
    const pct=total?Math.round(r.total/total*1000)/10:0;
    const width=Math.max(8,pct);
    const label=/^\d{4}-\d{2}-\d{2}$/.test(r.label)?fmtDate(r.label):r.label;
    return `<div class="collection-row"><div class="collection-label"><strong>${label}</strong><span>${r.count} giao dịch</span></div><div class="collection-bar"><i style="width:${width}%"></i><em>${pct}%</em></div><strong class="collection-money">${money(r.total)}</strong></div>`;
  }).join(""):`<div class="collection-empty">Chưa có khoản thu trong kỳ</div>`;
  const totalBox=`<div class="collection-total"><span>Tổng đã thu</span><strong>${money(total)}</strong></div>`;
  return `<div class="collection-grid"><div class="panel collection-panel"><div class="panel-head"><div><h3>Theo dõi thu tiền theo ngày</h3><div class="panel-sub">Mỗi dòng là tổng tiền đã thu của một ngày, tính doanh thu trước VAT</div></div></div>${totalBox}<div class="collection-list">${renderRows(datePg.items)}</div>${paginationBar("dashboard.collection",datePg)}</div><div class="panel collection-panel"><div class="panel-head"><div><h3>Theo dõi thu tiền theo nguồn thu</h3><div class="panel-sub">Mỗi dòng là tổng tiền đã thu của một nguồn thu, tính doanh thu trước VAT</div></div></div>${totalBox}<div class="collection-list">${renderRows(routePg.items)}</div>${paginationBar("dashboard.collection.route",routePg)}</div></div>`;
}
function renderRankingTable(rankingRows){
  const rows=rankingRows.filter(r=>state.rankingFilter==="all"||state.rankingFilter==="company"&&r.type==="Top công ty"||state.rankingFilter==="team"&&r.type.startsWith("Top team")||state.rankingFilter==="region"&&r.type.startsWith("Top khu vực"));
  const pg=paginateRows("dashboard.ranking",rows);
  const rankingButton=(key,label)=>`<button class="btn ${state.rankingFilter===key?"primary":"ghost"} ranking-filter" data-ranking-filter="${key}">${label}</button>`;
  const rankClass=r=>`rank-row rank-${String(r.rankLabel).replace("Top ","")}`;
  return `<div class="panel rank-panel ranking-panel"><div class="panel-head ranking-head"><div><h3>BẢNG XẾP HẠNG</h3><div class="panel-sub">Xét theo doanh thu KPI</div></div><div class="ranking-actions">${rankingButton("company","Top Công ty")}${rankingButton("region","Top khu vực")}${rankingButton("team","Top Team")}</div></div><table class="rank-table ranking-table"><thead><tr><th>Nhóm xếp hạng</th><th>Hạng</th><th>Nhân sự</th><th>Team</th><th>Khu vực</th><th>Doanh thu KPI</th></tr></thead><tbody>${pg.items.map(r=>`<tr class="${rankClass(r)}"><td><strong>${r.type}</strong></td><td><span class="rank-badge">${String(r.rankLabel).replace("Top ","")}</span></td><td><div class="ranking-person"><strong>${r.name}</strong><span>${r.code}</span></div></td><td><span class="ranking-chip">${r.team}</span></td><td>${r.region}</td><td class="ranking-money">${money(r.kpi)}</td></tr>`).join("")}</tbody></table>${paginationBar("dashboard.ranking",pg)}</div>`;
}
function exportOverviewExcel(){
  const d=overviewExportData();
  downloadExcel(`tong-quan-mqhouse-${selectedPeriodMonth()}.xls`,[
    tableToExcelHtml("Tổng quan",["Chỉ tiêu","Giá trị"],[
      ["Tổng doanh thu cọc",exportMoney(d.sums.deposit)],
      ["Tổng doanh thu GDTC",exportMoney(d.sums.gdtc)],
      ["Tổng doanh thu GDTC đã thu",exportMoney(d.sums.paid)],
      ["Tổng doanh thu KPI",exportMoney(d.kpi)],
      ["Tổng thu nhập sale",exportMoney(d.income)],
      ["Tỷ lệ GDTC đã thu",`${d.sums.gdtc?Math.round(d.sums.paid/d.sums.gdtc*1000)/10:0}%`]
    ]),
    tableToExcelHtml("Doanh thu theo team - khu vực",["Khu vực","Team","Tổng giao dịch","Doanh thu cọc","Doanh thu GDTC","Doanh thu KPI","Doanh thu GDTC đã thu","Thu nhập","% thu nhập sale"],d.combinedRows.map(r=>[r.region,r.team,formatDealCount(r.dealCount),exportMoney(r.deposit),exportMoney(r.gdtc),exportMoney(r.kpi),exportMoney(r.paid),exportMoney(r.income),`${r.paid?Math.round(r.income/r.paid*1000)/10:0}%`])),
    tableToExcelHtml("Bảng xếp hạng",["Nhóm xếp hạng","Hạng","Nhân sự","Mã NV","Team","Khu vực","Doanh thu KPI"],d.rankingRows.map(r=>[r.type,r.rankLabel,r.name,r.code,r.team,r.region,exportMoney(r.kpi)]))
  ]);
  showToast("Đã xuất file Excel tổng quan");
}
function exportTransactionsExcel(){
  const rows=filteredTransactions().map(x=>[x.dealType,x.depositDate,x.customer,x.phone,x.ownerInfo,x.project,x.district,x.room,exportMoney(x.deposit),exportMoney(x.roomPrice),x.term,x.commissionRate,exportMoney(x.projectCommission),x.ratio,exportMoney(x.depositRevenue),exportMoney(x.gdtcRevenue),exportMoney(x.vat),exportMoney(x.netRevenue),x.expectedGdtcDate,x.actualGdtcDate,periodShortLabel(x.gdtcMonth),x.commissionDate,x.saleStructure,x.employeeCode,x.employee,x.team,x.region,x.paymentRoute,x.receiptSentDate,x.paymentDueDate,overdueNotes(x).join("; ")]);
  downloadExcel(`bang-giao-dich-mqhouse-${selectedPeriodMonth()}.xls`,[tableToExcelHtml("Bảng giao dịch",["Tình trạng","Ngày cọc","Khách hàng","SĐT","Thông tin chủ nhà","Dự án","Quận","Phòng","Tiền cọc","Giá phòng","Thời hạn","% HH","HH dự án","Hệ số","DT cọc","DT GDTC","VAT","DT sau VAT","Ngày GDTC dự kiến","Ngày GDTC thực tế","Tháng GDTC","Ngày thu HH","Mã sale / cơ cấu","Mã NV","Nhân sự","Team","Khu vực","Thu Tiền","Ngày gửi phiếu thu","Lịch hẹn thanh toán","Nhắc hạn"],rows)]);
  showToast("Đã xuất file Excel bảng giao dịch");
}
function exportPayrollExcel(){
  const rows=payrollFilterPeople(scopedPeople()).map(p=>{const pay=payrollForPerson(p),status=payrollStatusForPerson(p);return [p.name,p.code,p.bankAccount||"",p.bank||"",p.team,p.region||"",exportMoney(pay.depositRevenue),exportMoney(pay.gdtcAfterVat),exportMoney(pay.paidGdtcAfterVat),exportMoney(pay.revenueDeduction),exportMoney(pay.salaryAdvance),exportMoney(pay.kpiBonus),exportMoney(pay.incomeBeforeTax),exportMoney(pay.tax),exportMoney(pay.netIncome),exportMoney(pay.kpiRevenue),pay.salaryCoef,formatDealCount(pay.deals),status]});
  downloadExcel(`bang-luong-kpi-mqhouse-${selectedPeriodMonth()}.xls`,[tableToExcelHtml("Bảng lương & KPI",["Nhân sự","Mã NV","STK","Ngân hàng","Team","Khu vực","Doanh thu cọc","DT GDTC","DT GDTC đã thu","Trừ Doanh thu","Ứng lương","Thưởng KPI","Thu nhập tháng","Thuế TNCN","Thu nhập sau thuế","Doanh thu KPI","Hệ số lương","Giao dịch","Trạng thái"],rows)]);
  showToast("Đã xuất file Excel bảng lương KPI");
}
function exportRegionManagerPayrollExcel(){
  const payrollRows=filteredRegionManagerPayrollAccounts();
  const totals=payrollRows.reduce((sum,item)=>{
    const d=item.data,split=regionManagerTeamSalarySplit(item);
    ["paidGdtc","saleSalary","qlkvSalary","ceoShare","regionCost","projectBringCost","companyCost"].forEach(k=>sum[k]+=toNumber(d[k]));
    sum.income+=regionManagerIncomeValue(d,split,item);
    sum.directTeamSalary+=split.directTeamSalary;
    sum.leadTeamsSalary+=split.leadTeamsSalary;
    sum.managerSalary+=split.adjustedManagerSalary;
    sum.commonProfit+=split.commonProfit;
    sum.regionProfit+=regionManagerAdjustedRegionProfit(item,d,split);
    sum.companyProfit+=split.companyProfit;
    return sum;
  },{paidGdtc:0,saleSalary:0,managerSalary:0,directTeamSalary:0,leadTeamsSalary:0,qlkvSalary:0,ceoShare:0,regionCost:0,projectBringCost:0,companyCost:0,commonProfit:0,regionProfit:0,companyProfit:0,income:0});
  const excelMoneyPct=value=>`${exportMoney(value)} (${percentValue(value,totals.paidGdtc)})`;
  const rows=payrollRows.map(item=>{
    const d=item.data,s=d.settings;
    const split=regionManagerTeamSalarySplit(item);
    const manager=regionManagerDisplay(item);
    return [manager.name,manager.code||"",item.region,split.directTeam||"",exportMoney(d.paidGdtc),percentValue(d.paidGdtc,d.companyRevenue),exportMoney(d.saleSalary),exportMoney(split.directTeamSalary),exportMoney(split.leadTeamsSalary),exportMoney(d.qlkvSalary),exportMoney(d.ceoShare),exportMoney(d.regionCost),exportMoney(d.projectBringCost),exportMoney(d.companyCost),exportMoney(split.commonProfit),exportMoney(regionManagerAdjustedRegionProfit(item,d,split)),exportMoney(split.companyProfit),exportMoney(regionManagerIncomeValue(d,split,item)),`${percentInputValue(s.regionProfitRate)}%`,`${percentInputValue(s.companyProfitRate)}%`];
  });
  if(payrollRows.length)rows.push(["Tổng số","",`${payrollRows.length} QLKV`,"",`${exportMoney(totals.paidGdtc)} (${percentValue(totals.paidGdtc,companyPaidGdtcRevenue())} tổng CTY)`,"",excelMoneyPct(totals.saleSalary),excelMoneyPct(totals.directTeamSalary),excelMoneyPct(totals.leadTeamsSalary),excelMoneyPct(totals.qlkvSalary),excelMoneyPct(totals.ceoShare),excelMoneyPct(totals.regionCost),excelMoneyPct(totals.projectBringCost),excelMoneyPct(totals.companyCost),excelMoneyPct(totals.commonProfit),excelMoneyPct(totals.regionProfit),excelMoneyPct(totals.companyProfit),excelMoneyPct(totals.income),"",""]);
  downloadExcel(`bang-luong-qlkv-mqhouse-${selectedPeriodMonth()}.xls`,[
    tableToExcelHtml("Tổng công ty",["Thông tin","Giá trị"],[["Tổng doanh thu công ty",exportMoney(companyPaidGdtcRevenue())],["Chi phí tổng công ty",exportMoney(totalCompanyCostSetting())]]),
    tableToExcelHtml("Bảng Lương QLKV",["QLKV","Mã NV","Khu vực","Team QLKV","DT khu vực","% trên tổng CTY","Lương Sale","Lương Team QLKV","Lương Leader","Lương QLKV","Lương CEO","Chi phí KV","Dự án mang về","Chi phí CTY","Lợi nhuận chung","LN KV","LN CTY","Thu nhập","% LN KV","% LN CTY"],rows)
  ]);
  showToast("Đã xuất file Excel bảng lương QLKV");
}
function exportHrExcel(){
  const rows=filteredHrPeople().map(p=>{const r=hrReviewForPerson(p);return [p.startDate,p.code,p.name,p.phone||"",p.birthDate||"",p.citizenId||"",p.bankAccount||"",p.bank||"",p.team,p.region,fmtCoef(p.salaryCoef),r.nextCoef?fmtCoef(r.nextCoef):"",exportMoney(r.threshold),exportMoney(r.monthKpi),p.employmentStatus||"Đang hoạt động",r.action,r.status,p.cccdBack||"",p.portrait||""]});
  downloadExcel(`du-lieu-nhan-su-ke-toan-${selectedPeriodMonth()}.xls`,[tableToExcelHtml("Dữ liệu nhân sự đẩy qua kế toán",["Ngày vào làm","Mã nhân viên","Họ và tên","SĐT","Ngày sinh","CCCD","STK","Ngân hàng","Team","Khu vực","HSL Hiện Tại","HSL Phấn Đấu","KPI phấn đấu","Doanh Thu KPI","Tình trạng hoạt động","Đánh giá","Duyệt","Hình CCCD","Hình nhân sự"],rows)]);
  showToast("Đã xuất dữ liệu nhân sự cho kế toán");
}
function navVisibility(){
  const loginRole=currentUser()?.role;
  const allowed=loginRole==="admin"?["dashboard","hrDashboard","transactions","alerts","commissionReceipts","customers","people","payroll","regionManagerPayrolls","managerPayroll","tracking","teamTracking","settings","accounts"]:state.role==="employee"?["dashboard","transactions","customers","payroll","tracking"]:state.role==="teamManager"?["dashboard","transactions","payroll","managerPayroll","tracking","teamTracking"]:state.role==="regionManager"?["dashboard","transactions","payroll","managerPayroll","tracking","teamTracking"]:state.role==="hr"?["dashboard","people","notifications","tracking","teamTracking","settings","accounts"]:state.role==="accountant"?["dashboard","transactions","alerts","commissionReceipts","payroll"]:["dashboard","hrDashboard","transactions","people","payroll","regionManagerPayrolls","managerPayroll","tracking","teamTracking","settings"];
  const managerPayrollNav=document.querySelector("[data-page='managerPayroll']");
  if(managerPayrollNav)managerPayrollNav.innerHTML=`<span>₫</span>${state.role==="regionManager"?"Bảng Lương QLKV":"Bảng Lương Quản Lý Team"}`;
  document.querySelectorAll(".nav-item").forEach(b=>b.style.display=allowed.includes(b.dataset.page)?"flex":"none");
  if(!allowed.includes(state.page))state.page="dashboard";
}
function hero(){
  const r=roles[state.role];
  const title=state.page==="hrDashboard"||state.page==="dashboard"&&state.role==="hr"?"MQHOUSE GROUP - QUẢN TRỊ NHÂN SỰ":state.page==="dashboard"&&(state.role==="accountant"||state.role==="director")?"MQHOUSE GROUP - TỔNG QUAN KẾ TOÁN":state.role==="employee"?`Chào ${activePerson()?.name||"nhân sự"},`:state.role==="teamManager"?`Quản lý ${activeTeam()},`:state.role==="regionManager"?`Quản lý khu vực ${activeRegion()},`:"Chào MQHouse,";
  return `<div class="hero"><div><p class="eyebrow" style="color:#8dd9d0">${scopeLabel().toUpperCase()}</p><h2>${title}</h2><p>${r.hero}</p></div>${["employee","teamManager","regionManager"].includes(state.role)?'<button class="btn primary" data-page-link="transactions">Xem giao dịch →</button>':""}</div>`;
}
function birthdayRows(){
  const selected=selectedPeriodMonth();
  const selectedMonth=Number(selected.slice(5,7));
  const selectedYear=Number(selected.slice(0,4));
  return people.filter(p=>p.birthDate&&Number(p.birthDate.slice(5,7))===selectedMonth)
    .map(p=>{
      const birthdayThisYear=new Date(selectedYear,selectedMonth-1,Number(p.birthDate.slice(8,10)));
      const today=currentAccountingDate();
      const age=p.birthDate?selectedYear-Number(p.birthDate.slice(0,4)):0;
      const day=Number(p.birthDate.slice(8,10));
      const isToday=today.getFullYear()===selectedYear&&today.getMonth()+1===selectedMonth&&today.getDate()===day;
      return {...p,day,age,isToday,birthdayThisYear};
    }).sort((a,b)=>a.day-b.day||a.name.localeCompare(b.name,"vi"));
}
function notificationsPage(){
  const rows=birthdayRows();
  const todayRows=rows.filter(p=>p.isToday);
  const activeRows=rows.filter(p=>isActiveEmploymentStatus(p.employmentStatus));
  const cards=`<div class="transaction-summary notification-summary"><div><span>Sinh nhật trong tháng</span><strong>${rows.length}</strong></div><div><span>Đang hoạt động</span><strong>${activeRows.length}</strong></div><div><span>Hôm nay</span><strong>${todayRows.length}</strong></div></div>`;
  const list=rows.length?rows.map(p=>`<div class="notification-row ${p.isToday?"today":""}"><div class="notification-date"><strong>${String(p.day).padStart(2,"0")}</strong><span>${periodShortLabel(selectedPeriodMonth())}</span></div><div><strong>${p.name}</strong><span>${p.code} · ${p.team} · ${p.region}</span></div><div><span>${p.age?`${p.age} tuổi`:"Chưa rõ tuổi"}</span><small>${p.employmentStatus||"Đang hoạt động"}</small></div><span class="badge ${p.isToday?"gold":"gray"}">${p.isToday?"Sinh nhật hôm nay":"Sắp sinh nhật"}</span></div>`).join(""):`<div class="collection-empty">Chưa có sinh nhật nhân sự trong ${periodShortLabel(selectedPeriodMonth())}</div>`;
  return `<div class="section-title"><div><h2>Thông Báo</h2><p>Tự nhắc sinh nhật nhân sự theo kỳ dữ liệu đang chọn</p></div></div>${cards}<div class="panel notification-panel"><div class="panel-head"><div><h3>Sinh nhật nhân sự</h3><div class="panel-sub">Dựa trên cột ngày tháng năm sinh trong sheet nhân sự</div></div></div><div class="notification-list">${list}</div></div>`;
}
function customerBadgeClass(lead){
  if(lead.status==="GDTC"||lead.status==="Đã cọc")return "gold";
  if(lead.status==="Không còn nhu cầu")return "gray";
  if(lead.temperature==="Nóng")return "danger";
  return "";
}
function customerStatusClass(status){
  if(status==="Mới")return "status-new";
  if(status==="Đang tư vấn")return "status-consulting";
  if(status==="Đã đi xem")return "status-viewed";
  if(status==="Đang đàm phán")return "status-negotiating";
  if(status==="Đã cọc")return "status-deposit";
  if(status==="GDTC")return "status-gdtc";
  if(status==="Không còn nhu cầu")return "status-lost";
  return "";
}
function customerTemperatureClass(temperature){
  return temperature==="Nóng"?"temp-hot":"temp-cold";
}
function customerStatusStyle(status){
  const styles={
    "Mới":"background:#eef1f3;color:#52606d;border-color:#d7dde2",
    "Đang tư vấn":"background:#eaf6ff;color:#0d5e8f;border-color:#b9dbf2",
    "Đã đi xem":"background:#edf7ed;color:#2f7d43;border-color:#bfe0c4",
    "Đang đàm phán":"background:#fff7df;color:#94610d;border-color:#efcf85",
    "Đã cọc":"background:#fff2d6;color:#966a14;border-color:#e8c77e",
    "GDTC":"background:#eafaf5;color:#0d6b50;border-color:#a8dccb",
    "Không còn nhu cầu":"background:#f0f2f4;color:#6d7885;border-color:#dfe4e8"
  };
  return styles[status]||"";
}
function customerTemperatureStyle(temperature){
  return temperature==="Nóng"?"background:#fff0ee;color:#b64238;border-color:#ffc8c0;font-weight:900":"background:#eef8f7;color:#0d5c55;border-color:#b9ddda;font-weight:900";
}
function customerStatusBadgeStyle(status){
  const styles={
    "Mới":"--pill-bg:#e9edf1;--pill-color:#3f4b57;--pill-border:#cbd4dc",
    "Đang tư vấn":"--pill-bg:#dff0ff;--pill-color:#075985;--pill-border:#8ec9ee",
    "Đã đi xem":"--pill-bg:#def7e4;--pill-color:#176a31;--pill-border:#8ed59e",
    "Đang đàm phán":"--pill-bg:#fff0bd;--pill-color:#8a5600;--pill-border:#e4bd4c",
    "Đã cọc":"--pill-bg:#ffe1b8;--pill-color:#9a4f00;--pill-border:#eca44b",
    "GDTC":"--pill-bg:#ccefe5;--pill-color:#075f46;--pill-border:#5fc2a5",
    "Không còn nhu cầu":"--pill-bg:#e1e4e8;--pill-color:#59636e;--pill-border:#b8c0c8"
  };
  return styles[status]||"";
}
function customerTemperatureBadgeStyle(temperature){
  return temperature==="Nóng"?"--pill-bg:#ffe0dc;--pill-color:#b3261e;--pill-border:#ff8b80":"--pill-bg:#dff5f1;--pill-color:#075f56;--pill-border:#7fcfc4";
}
function customerDistrictPicker(selected=[],name="districts",extraClass="",leadId=""){
  const values=Array.isArray(selected)?selected:String(selected||"").split(/[,;]+/).map(x=>x.trim()).filter(Boolean);
  const data=leadId?` data-id="${leadId}"`:"";
  const options=districts.map(x=>`<label><input type="checkbox" name="${name}" value="${x}" ${values.includes(x)?"checked":""}${data}> <span>${x}</span></label>`).join("");
  if(extraClass.includes("compact")){
    const label=values.length?htmlEscape(values.join(", ")):"Chọn quận";
    return `<details class="customer-district-menu"><summary>${label}</summary><div class="customer-district-picker ${extraClass}">${options}</div></details>`;
  }
  return `<div class="customer-district-picker ${extraClass}">${options}</div>`;
}
function customerTrackingPage(){
  if(state.role!=="employee")return `<div class="empty-state"><h3>Trang này dành cho nhân viên sale</h3><p>Vui lòng đăng nhập bằng tài khoản sale để theo dõi khách hàng cá nhân.</p></div>`;
  const owner=activeCustomerOwner();
  const allRows=customerLeadRows();
  const rows=filteredCustomerLeads();
  const pg=paginateRows("customers",rows);
  const overdue=allRows.filter(isCustomerFollowOverdue).length;
  const today=allRows.filter(isCustomerFollowToday).length;
  const hot=allRows.filter(x=>x.temperature==="Nóng"&&!["Đã cọc","GDTC","Không còn nhu cầu"].includes(x.status)).length;
  const active=allRows.filter(x=>!["Đã cọc","GDTC","Không còn nhu cầu"].includes(x.status)).length;
  const opts=(items,value,all="Tất cả")=>`<option value="">${all}</option>${items.map(x=>`<option value="${x}" ${value===x?"selected":""}>${x}</option>`).join("")}`;
  const formOpts=(items,selected="")=>items.map(x=>`<option value="${x}" ${selected===x?"selected":""}>${x}</option>`).join("");
  const summary=`<div class="transaction-summary customer-summary"><div><span>Khách đang chăm</span><strong>${active}</strong></div><div><span>Cần chăm hôm nay</span><strong>${today}</strong></div><div><span>Quá hạn chăm sóc</span><strong>${overdue}</strong></div><div><span>Khách nóng</span><strong>${hot}</strong></div></div>`;
  const filters=`<div class="toolbar customer-toolbar"><input class="search" id="customerQuery" placeholder="Tìm tên, SĐT, nhu cầu, quận..." value="${htmlEscape(state.customerQuery)}"><div class="filter-row"><label class="filter-field"><span>Ngân sách từ</span><input id="customerBudgetMin" class="money-setting" inputmode="numeric" placeholder="Từ" value="${htmlEscape(state.customerBudgetMin)}"></label><label class="filter-field"><span>Ngân sách đến</span><input id="customerBudgetMax" class="money-setting" inputmode="numeric" placeholder="Đến" value="${htmlEscape(state.customerBudgetMax)}"></label><label class="filter-field"><span>Quận</span><select id="customerDistrictFilter">${opts(districts,state.customerDistrictFilter)}</select></label><label class="filter-field"><span>Trạng thái</span><select id="customerStatus">${opts(customerStatuses,state.customerStatus)}</select></label><label class="filter-field"><span>Mức độ</span><select id="customerTemperature">${opts(customerTemperatures,state.customerTemperature)}</select></label><label class="filter-field"><span>Lịch chăm</span><select id="customerFollowFilter"><option value="" ${!state.customerFollowFilter?"selected":""}>Tất cả</option><option value="today" ${state.customerFollowFilter==="today"?"selected":""}>Hôm nay</option><option value="overdue" ${state.customerFollowFilter==="overdue"?"selected":""}>Quá hạn</option><option value="week" ${state.customerFollowFilter==="week"?"selected":""}>7 ngày tới</option></select></label><button class="btn ghost" id="clearCustomerFilters">Xóa lọc</button></div></div>`;
  const form=`<div class="panel customer-form-panel"><div class="panel-head"><div><h3>Thêm khách hàng mới</h3><div class="panel-sub">${htmlEscape(owner.name)} · ${htmlEscape(owner.code)}</div></div></div><form id="customerLeadForm" class="customer-form-grid"><label>Tên khách<input name="customerName" required placeholder="Tên khách hàng"></label><label>Số điện thoại<input name="phone" required placeholder="0909..."></label><label>Nhu cầu<input name="need" placeholder="Căn 1PN, studio, gần trường..."></label><label>Ngân sách<input name="budget" class="money-setting" inputmode="numeric" placeholder="VD: 12000000"></label><div class="customer-district-field"><span>Khu vực / Quận</span>${customerDistrictPicker([],"districts","compact form")}</div><label>Nguồn khách<select name="source">${formOpts(customerSources,"Facebook")}</select></label><label>Mức độ<select name="temperature" class="${customerTemperatureClass("Nóng")}" style="${customerTemperatureStyle("Nóng")}">${formOpts(customerTemperatures,"Nóng")}</select></label><label>Ngày dự kiến ở<input name="moveInDate" type="date"></label><label>Ngày chăm tiếp theo<input name="nextFollowDate" type="date"></label><label class="wide">Ghi chú<textarea name="note" placeholder="Nội dung trao đổi, yêu cầu đặc biệt..."></textarea></label><button class="btn primary">Lưu khách hàng</button></form></div>`;
  const statusOptions=lead=>customerStatuses.map(x=>`<option value="${x}" ${lead.status===x?"selected":""}>${x}</option>`).join("");
  const tempOptions=lead=>customerTemperatures.map(x=>`<option value="${x}" ${lead.temperature===x?"selected":""}>${x}</option>`).join("");
  const tableRows=pg.items.length?pg.items.map(lead=>`<tr class="${isCustomerFollowOverdue(lead)?"is-overdue":""}"><td><input class="cell-input customer-field" data-id="${lead.id}" data-field="customerName" value="${htmlEscape(lead.customerName||"")}"></td><td><input class="cell-input customer-field customer-phone-input" data-id="${lead.id}" data-field="phone" value="${htmlEscape(lead.phone||"")}"></td><td><input class="cell-input customer-field" data-id="${lead.id}" data-field="need" value="${htmlEscape(lead.need||"")}"></td><td><input class="cell-input customer-field money-setting" data-id="${lead.id}" data-field="budget" inputmode="numeric" value="${lead.budget?plainNumber(lead.budget):""}"></td><td>${customerDistrictPicker(lead.districts||lead.district,"districts","compact",lead.id)}</td><td><select class="cell-input customer-field" data-id="${lead.id}" data-field="source">${formOpts(customerSources,lead.source||"Facebook")}</select></td><td><input class="cell-input customer-field" data-id="${lead.id}" data-field="moveInDate" type="date" value="${htmlEscape(lead.moveInDate||"")}"></td><td><span class="customer-select-pill" style="${customerStatusBadgeStyle(lead.status)}"><select class="customer-field" data-id="${lead.id}" data-field="status">${statusOptions(lead)}</select></span></td><td><span class="customer-select-pill" style="${customerTemperatureBadgeStyle(lead.temperature)}"><select class="customer-field" data-id="${lead.id}" data-field="temperature">${tempOptions(lead)}</select></span></td><td><input class="cell-input customer-field" data-id="${lead.id}" data-field="lastContactDate" type="date" value="${htmlEscape(lead.lastContactDate||"")}"></td><td><input class="cell-input customer-field" data-id="${lead.id}" data-field="nextFollowDate" type="date" value="${htmlEscape(lead.nextFollowDate||"")}"></td><td><textarea class="cell-input customer-field customer-note-input" data-id="${lead.id}" data-field="note">${htmlEscape(lead.note||"")}</textarea></td><td><button class="btn ghost customer-delete" data-id="${lead.id}">Xóa</button></td></tr>`).join(""):`<tr><td colspan="13" class="muted">Chưa có khách hàng theo bộ lọc hiện tại</td></tr>`;
  return `<div class="section-title"><div><h2>Theo dõi khách hàng</h2><p>Danh sách chăm sóc riêng của ${htmlEscape(owner.name||"nhân viên sale")} · ${allRows.length} khách</p></div></div>${summary}${form}${filters}<div class="table-wrap customer-table-wrap"><table class="data-table customer-table"><thead><tr><th>Khách hàng</th><th>SĐT</th><th>Nhu cầu</th><th>Ngân sách</th><th>Khu vực</th><th>Nguồn khách</th><th>Ngày dự kiến ở</th><th>Trạng thái</th><th>Mức độ</th><th>Lần tương tác</th><th>Chăm tiếp theo</th><th>Ghi chú nhanh</th><th></th></tr></thead><tbody>${tableRows}</tbody></table></div>${paginationBar("customers",pg)}`;
}
function saveCustomerLead(e){
  e.preventDefault();
  const owner=activeCustomerOwner();
  if(!owner.code){showToast("Tài khoản sale chưa gắn mã nhân sự");return}
  const formData=new FormData(e.target);
  const data=Object.fromEntries(formData.entries());
  const lead=normalizeCustomerLead({
    id:`KH${customerLeadSeq++}`,
    ownerCode:owner.code,
    ownerName:owner.name,
    customerName:String(data.customerName||"").trim(),
    phone:String(data.phone||"").trim(),
    need:String(data.need||"").trim(),
    budget:toNumber(data.budget),
    districts:formData.getAll("districts").map(x=>String(x||"").trim()).filter(Boolean),
    project:"",
    moveInDate:String(data.moveInDate||"").trim(),
    source:String(data.source||"").trim()||"Khác",
    status:"Mới",
    temperature:String(data.temperature||"Nóng"),
    lastContactDate:todayKey(),
    nextFollowDate:String(data.nextFollowDate||"").trim(),
    note:String(data.note||"").trim(),
    createdAt:new Date().toISOString(),
    updatedAt:new Date().toISOString()
  });
  customerLeads.push(lead);
  saveAppData();
  render();
  showToast("Đã lưu khách hàng mới");
}
function updateCustomerLeadField(input){
  const lead=customerLeads.find(x=>x.id===input.dataset.id);
  if(!lead)return;
  const field=input.dataset.field;
  let value=input.value;
  if(field==="budget")value=toNumber(value);
  if(["nextFollowDate","lastContactDate","moveInDate"].includes(field))value=normalizeImportDate(value)||"";
  lead[field]=value;
  lead.updatedAt=new Date().toISOString();
  normalizeCustomerLead(lead);
  saveAppData();
  render();
  showToast("Đã cập nhật khách hàng");
}
function updateCustomerLeadDistricts(input){
  const lead=customerLeads.find(x=>x.id===input.dataset.id);
  if(!lead)return;
  const picker=input.closest(".customer-district-picker");
  lead.districts=[...picker.querySelectorAll("input:checked")].map(x=>x.value);
  lead.district=lead.districts.join(", ");
  lead.updatedAt=new Date().toISOString();
  saveAppData();
  showToast("Đã cập nhật khu vực/quận");
}
function deleteCustomerLead(id){
  const lead=customerLeads.find(x=>x.id===id);
  if(!lead)return;
  if(!confirm(`Xóa khách hàng ${lead.customerName||""}?`))return;
  customerLeads=customerLeads.filter(x=>x.id!==id);
  saveAppData();
  render();
  showToast("Đã xóa khách hàng");
}
function companyOverview(){
  const allTx=scopedTransactions();
  const allKpiTx=scopedAllTransactions().filter(x=>x.gdtcMonth===selectedPeriodMonth());
  const allPeopleInScope=scopedPeople();
  const combinedRows=combinedOverviewRows(allPeopleInScope,allTx,allPeopleInScope.map(p=>({person:p,pay:payrollForPerson(p)})),allKpiTx);
  const tx=overviewFilterTransactions(allTx);
  const kpiTx=overviewFilterTransactions(allKpiTx);
  const peopleInScope=overviewFilterPeople(allPeopleInScope);
  const payrollData=peopleInScope.map(p=>({person:p,pay:payrollForPerson(p)}));
  const metrics=transactionMetrics(tx);
  const sums={deposit:metrics.depositRevenue,gdtc:metrics.netRevenue,paid:metrics.paidNetRevenue};
  const kpi=gdtcMonthKpiRevenue(kpiTx);
  const income=payrollData.reduce((sum,x)=>sum+x.pay.incomeBeforeTax,0);
  const paidRate=sums.gdtc?Math.round(sums.paid/sums.gdtc*1000)/10:0;
  const incomeRate=sums.paid?Math.round(income/sums.paid*1000)/10:0;
  const missingEmployeeCode=peopleInScope.filter(p=>!String(p.code||"").trim()).length;
  const activePeople=peopleInScope.filter(p=>isActiveEmploymentStatus(p.employmentStatus)).length;
  const cardData=state.role==="teamManager"?[
    ["TỔNG NHÂN SỰ",peopleInScope.length,`Chưa mã NV: ${missingEmployeeCode} · Đang hoạt động: ${activePeople}`],
    ["TỔNG GIAO DỊCH",formatDealCount(metrics.dealCount),`${peopleInScope.length} nhân sự trong team`],
    ["TỔNG DOANH THU CỌC",money(sums.deposit),"Theo ngày cọc trong kỳ"],
    ["TỔNG DOANH THU GDTC ĐÃ THU",money(sums.paid),`Chưa thu ${money(Math.max(0,sums.gdtc-sums.paid))}`],
    ["TỔNG DOANH THU KPI",money(kpi),"Theo tháng GDTC đang chọn"]
  ]:[
    ["TỔNG DOANH THU CỌC",money(sums.deposit),`${formatDealCount(metrics.dealCount)} giao dịch theo hệ số`],
    ["TỔNG DOANH THU GDTC",money(sums.gdtc),`Tỷ lệ đã thu ${paidRate}%`],
    ["TỔNG DOANH THU GDTC ĐÃ THU",money(sums.paid),`Chưa thu ${money(Math.max(0,sums.gdtc-sums.paid))}`],
    ["TỔNG DOANH THU KPI",money(kpi),"Theo tháng GDTC đang chọn"],
    ["TỔNG THU NHẬP SALE",money(income),`Tỷ lệ ${incomeRate}% trên doanh thu GDTC đã thu`]
  ];
  const cards=`<div class="transaction-summary overview-summary">${cardData.map(c=>`<div><span>${c[0]}</span><strong>${c[1]}</strong><small>${c[2]}</small></div>`).join("")}</div>`;
  const rankedPeople=payrollData.map(x=>({...x,kpi:personGdtcMonthKpiRevenue(x.person)})).sort((a,b)=>b.kpi-a.kpi).map((x,i)=>({rank:i+1,name:x.person.name,code:x.person.code,team:x.person.team,region:x.person.region,kpi:x.kpi,income:x.pay.netIncome,paid:x.pay.paidGdtcAfterVat,gdtc:x.pay.gdtcAfterVat}));
  const combinedTable=renderOverviewCombinedTable(combinedRows);
  const districtTable=state.role==="director"?renderDirectorDistrictRevenueTable(tx,kpiTx):"";
  const topInGroup=field=>Object.values(rankedPeople.reduce((a,p)=>{const key=p[field]||"Chưa phân loại";if(!a[key]||p.kpi>a[key].kpi)a[key]={...p,group:key};return a},{})).sort((a,b)=>b.kpi-a.kpi);
  const allRankingRows=[
    ...rankedPeople.slice(0,3).map((p,i)=>({...p,type:"Top công ty",rankLabel:`Top ${i+1}`})),
    ...topInGroup("team").map(p=>({...p,type:`Top team ${p.group}`,rankLabel:"Top 1"})),
    ...topInGroup("region").map(p=>({...p,type:`Top khu vực ${p.group}`,rankLabel:"Top 1"}))
  ];
  const exportBar=["employee","teamManager"].includes(state.role)?"":`<div class="export-bar"><button class="btn primary" id="exportOverviewExcel">Xuất Excel tổng quan</button></div>`;
  const directorYearChart=state.role==="director"?directorOverviewRevenueChart():"";
  const desktopContent=exportBar+hero()+cards+directorYearChart+(state.role==="teamManager"?teamOverviewRevenueChart():state.role==="regionManager"?combinedTable+districtTable+teamOverviewRevenueChart():combinedTable+districtTable+renderCollectionTracking(tx));
  return state.role==="teamManager"?teamManagerMobileHome()+`<div class="role-desktop-dashboard">${desktopContent}</div>`:desktopContent;
}
function directorOverviewRevenueChart(year=selectedPayrollMonth().slice(0,4)){
  const months=monthsForYear(year);
  const sourceTx=scopedAllTransactions();
  const sourcePeople=scopedPeople();
  const values=months.map(m=>{
    const monthTx=sourceTx.filter(x=>displayPeriodMonth(x)===m);
    const metrics=transactionMetrics(monthTx,m);
    const monthKpi=sourcePeople.reduce((sum,p)=>sum+payrollForPersonAtMonth(p,m).kpiRevenue,0);
    return {paid:metrics.paidNetRevenue,kpi:monthKpi};
  });
  const topBillion=Math.max(5,Math.ceil(Math.max(0,...values.flatMap(v=>[v.paid,v.kpi]))/1000000000));
  const scaleValues=Array.from({length:topBillion+1},(_,i)=>topBillion-i);
  const max=topBillion*1000000000;
  const scale=`<div class="employee-chart-scale director-chart-scale" style="--scale-lines:${scaleValues.length}"><strong>Tỷ</strong>${scaleValues.map(v=>`<div><span>${v}</span></div>`).join("")}</div>`;
  return `<div class="panel employee-chart-panel team-overview-chart director-overview-chart"><div class="panel-head"><div><h3>Sơ đồ Doanh Thu Theo Năm</h3><div class="panel-sub">Doanh thu GDTC đã thu và Doanh thu KPI theo 12 tháng năm ${year}</div></div><div class="legend"><span><i style="background:var(--blue)"></i>Doanh thu GDTC đã thu</span><span><i style="background:var(--teal)"></i>Doanh Thu KPI</span></div></div><div class="employee-chart-layout">${scale}<div class="employee-month-chart" style="--scale-steps:${topBillion}">${months.map((m,i)=>`<button type="button" class="employee-month month-click"><span class="month-tooltip"><b>T${Number(m.slice(5))}/${year}</b><em>Doanh thu GDTC đã thu: ${money(values[i].paid)}</em><em>Doanh Thu KPI: ${money(values[i].kpi)}</em></span><span class="employee-bars"><i class="revenue" style="height:${Math.min(100,values[i].paid/max*100)}%"></i><i class="paid" style="height:${Math.min(100,values[i].kpi/max*100)}%"></i></span><strong>T${Number(m.slice(5))}</strong></button>`).join("")}</div></div></div>`;
}
function dashboard(){
  const employee=activePerson(), isEmp=state.role==="employee", isMgr=state.role==="teamManager"||state.role==="regionManager";
  if(state.role==="hr")return hrOverviewPage();
  const cards=isEmp?[
    ["Doanh thu GDTC",money(employee.revenue),"10,2 giao dịch quy đổi"],
    ["Thu nhập tháng",money(employee.income),"Đã gồm thưởng KPI"],
    ["Đợt 2",money(20543715),"Dự kiến thanh toán 10/07"],
    ["KPI tháng","118%","Vượt 18% mục tiêu"]
  ]:isMgr?[
    ["Doanh thu team",money(327630300),"Đạt 82% mục tiêu"],
    ["Giao dịch quy đổi","77,2","14 nhân sự phụ trách"],
    ["Tổng thu nhập",money(160912535),"Kỳ tháng 06/2026"],
    ["Chờ đối soát","3 giao dịch","Cần xử lý trước khi khóa"]
  ]:[
    ["Doanh thu GDTC",money(1823597288),"420,2 giao dịch quy đổi"],
    ["Doanh thu sau VAT",money(1641671059),"90,02% doanh thu GDTC"],
    ["Tổng thu nhập",money(815920670),"102 nhân sự phát sinh"],
    ["Cần đối soát","20 cảnh báo","14 tài khoản chưa hợp lệ"]
  ];
  const kpis=`<div class="grid kpi-grid">${cards.map((c,i)=>`<div class="kpi-card"><div class="label">${c[0]}</div><div class="value">${c[1]}</div><div class="trend ${i===3&&!isEmp?"warn":""}">${c[2]}</div></div>`).join("")}</div>`;
  if(isEmp)return employeeOverviewPage();
  if(state.role==="accountant"||state.role==="director"||state.role==="teamManager"||state.role==="regionManager")return companyOverview();
  const max=Math.max(...teams.map(t=>t.revenue));
  const chart=`<div class="panel"><div class="panel-head"><div><h3>Doanh thu & thu nhập theo team</h3><div class="panel-sub">So sánh 5 đơn vị dẫn đầu</div></div><div class="legend"><span><i style="background:var(--teal)"></i>Doanh thu</span><span><i style="background:var(--gold)"></i>Thu nhập</span></div></div><div class="chart">${teams.map(t=>`<div class="bar-group"><div class="bar revenue" style="height:${t.revenue/max*100}%"></div><div class="bar income" style="height:${t.income/max*100}%"></div><div class="bar-label">${t.team}</div></div>`).join("")}</div></div>`;
  const progress=`<div class="panel"><div class="panel-head"><div><h3>Tiến độ mục tiêu</h3><div class="panel-sub">Doanh thu GDTC tháng 6</div></div></div><div class="progress-list">${teams.map(t=>`<div class="progress-row"><strong>${t.team}</strong><div class="progress-track"><div class="progress-fill" style="width:${t.target}%"></div></div><span>${t.target}%</span></div>`).join("")}</div></div>`;
  const alerts=`<div class="panel" style="margin-top:18px"><div class="panel-head"><div><h3>Việc cần xử lý</h3><div class="panel-sub">Tự động phát hiện từ dữ liệu kỳ lương</div></div></div><div class="alert-list"><div class="alert error"><strong>14 nhân sự chưa có tài khoản hợp lệ</strong><span>Ưu tiên cao</span></div><div class="alert"><strong>6 giao dịch thiếu ngày GDTC thực tế</strong><span>Cần bổ sung</span></div><div class="alert"><strong>169 dòng chưa xác định tuyến nhận tiền</strong><span>Chờ đối soát</span></div></div></div>`;
  return hero()+kpis+`<div class="grid panel-grid">${chart}${progress}</div>`+(state.role==="director"||state.role==="accountant"?alerts:"");
}
function teamOverviewRevenueChart(year=selectedPayrollMonth().slice(0,4)){
  const months=monthsForYear(year);
  const values=months.map(m=>{
    const monthTx=scopedAllTransactions().filter(x=>displayPeriodMonth(x)===m);
    const metrics=transactionMetrics(monthTx,m);
    const monthKpi=scopedPeople().reduce((sum,p)=>sum+payrollForPersonAtMonth(p,m).kpiRevenue,0);
    return {
      paid:metrics.paidNetRevenue,
      kpi:monthKpi
    };
  });
  const teamManagerScale=state.role==="teamManager";
  const max=teamManagerScale?300000000:1000000000;
  const scaleValues=teamManagerScale?[300,200,150,100,50,0]:[1000,500,300,200,100,0];
  const scale=`<div class="employee-chart-scale team-chart-scale"><strong>Triệu</strong>${scaleValues.map(v=>`<div><span>${v}</span></div>`).join("")}</div>`;
  return `<div class="panel employee-chart-panel team-overview-chart"><div class="panel-head"><div><h3>Sơ đồ Thống Kê Theo Năm</h3><div class="panel-sub">Doanh thu GDTC đã thu và Doanh thu KPI theo tháng GDTC</div></div><div class="legend"><span><i style="background:var(--blue)"></i>Doanh thu GDTC đã thu</span><span><i style="background:var(--teal)"></i>Doanh Thu KPI</span></div></div><div class="employee-chart-layout">${scale}<div class="employee-month-chart">${months.map((m,i)=>`<button type="button" class="employee-month month-click"><span class="month-tooltip"><b>T${Number(m.slice(5))}/${year}</b><em>Doanh thu GDTC đã thu: ${money(values[i].paid)}</em><em>Doanh Thu KPI: ${money(values[i].kpi)}</em></span><span class="employee-bars"><i class="revenue" style="height:${Math.min(100,values[i].paid/max*100)}%"></i><i class="paid" style="height:${Math.min(100,values[i].kpi/max*100)}%"></i></span><strong>T${Number(m.slice(5))}</strong></button>`).join("")}</div></div></div>`;
}
function employeeRevenueChart(person,year=selectedPayrollMonth().slice(0,4)){
  const months=monthsForYear(year);
  const values=months.map(m=>({metrics:employeeMonthMetrics(person,m),pay:payrollForPersonAtMonth(person,m)}));
  const max=100000000;
  const scale=`<div class="employee-chart-scale"><strong>Triệu</strong>${[100,50,30,20,10,5,0].map(v=>`<div><span>${v}</span></div>`).join("")}</div>`;
  return `<div class="panel employee-chart-panel"><div class="panel-head"><div><h3>Sơ đồ Thống Kê Theo Năm</h3><div class="panel-sub">Bấm vào từng tháng để xem số chi tiết</div></div><div class="legend"><span><i style="background:var(--blue)"></i>Doanh thu GDTC đã Thu</span><span><i style="background:var(--teal)"></i>Doanh Thu KPI</span><span><i style="background:var(--gold)"></i>Thu nhập trước thuế</span></div></div><div class="employee-chart-layout">${scale}<div class="employee-month-chart">${months.map((m,i)=>`<button type="button" class="employee-month month-click"><span class="month-tooltip"><b>T${Number(m.slice(5))}/${year}</b><em>Doanh thu GDTC đã Thu: ${money(values[i].metrics.paidNetRevenue)}</em><em>Doanh Thu KPI: ${money(values[i].metrics.kpiRevenue)}</em><em>Thu nhập trước thuế: ${money(values[i].pay.incomeBeforeTax)}</em></span><span class="employee-bars"><i class="revenue" style="height:${Math.min(100,values[i].metrics.paidNetRevenue/max*100)}%"></i><i class="paid" style="height:${Math.min(100,values[i].metrics.kpiRevenue/max*100)}%"></i><i class="kpi" style="height:${Math.min(100,values[i].pay.incomeBeforeTax/max*100)}%"></i></span><strong>T${Number(m.slice(5))}</strong></button>`).join("")}</div></div></div>`;
}
function employeeCoefTimeline(person,year=selectedPayrollMonth().slice(0,4)){
  const rows=(person.salaryHistory||[]).filter(h=>String(h.month).slice(0,4)===String(year));
  const source=rows.length?rows:(person.salaryHistory||[]);
  return `<div class="panel employee-coef-panel"><div class="panel-head"><div><h3>Quá trình hệ số lương</h3><div class="panel-sub">Lịch sử tăng giảm hệ số trong năm ${year}</div></div></div><div class="coef-timeline">${source.map(h=>`<div><span>${periodShortLabel(h.month)}</span><strong>HSL ${fmtCoef(h.coef)}</strong><small>${h.note||""}</small></div>`).join("")||'<div class="collection-empty">Chưa có lịch sử hệ số lương</div>'}</div></div>`;
}
function employeeAchievements(person,month=selectedPayrollMonth()){
  const rows=people.map(p=>({person:p,kpi:personGdtcMonthKpiRevenue(p,month)})).filter(x=>x.kpi>0);
  const sorted=[...rows].sort((a,b)=>b.kpi-a.kpi||String(a.person.name).localeCompare(String(b.person.name),"vi"));
  const current=sorted.find(x=>x.person.code===person.code);
  if(!current)return [];
  const results=[];
  const companyRank=sorted.findIndex(x=>x.person.code===person.code)+1;
  if(companyRank>0&&companyRank<=3)results.push({scope:"company",rank:companyRank,title:`Top ${companyRank} công ty`,label:`Top ${companyRank} công ty`,kpi:current.kpi});
  const teamRows=sorted.filter(x=>x.person.team===person.team);
  const teamRank=teamRows.findIndex(x=>x.person.code===person.code)+1;
  if(teamRank===1&&teamRows.length)results.push({scope:"team",rank:1,title:`Top 1 team ${person.team}`,label:`Top 1 team`,kpi:current.kpi});
  const regionRows=sorted.filter(x=>x.person.region===person.region);
  const regionRank=regionRows.findIndex(x=>x.person.code===person.code)+1;
  if(regionRank===1&&regionRows.length)results.push({scope:"region",rank:1,title:`Top 1 khu vực ${person.region}`,label:`Top 1 khu vực`,kpi:current.kpi});
  return results;
}
function syncAchievementHistory(person,achievements,month=selectedPayrollMonth()){
  person.achievementHistory=person.achievementHistory||[];
  let changed=false;
  achievements.forEach(a=>{
    const key=`${month}|${a.scope}|${a.rank}`;
    const existing=person.achievementHistory.find(h=>h.key===key);
    if(existing){
      if(existing.kpi!==a.kpi||existing.title!==a.title){
        existing.kpi=a.kpi;
        existing.title=a.title;
        existing.note=`Đạt ${a.title}`;
        changed=true;
      }
    }else{
      person.achievementHistory.push({key,month,scope:a.scope,rank:a.rank,title:a.title,kpi:a.kpi,note:`Đạt ${a.title}`});
      changed=true;
    }
  });
  if(changed)saveAppData();
}
function employeeAchievementPanel(person,month=selectedPayrollMonth()){
  const achievements=employeeAchievements(person,month);
  syncAchievementHistory(person,achievements,month);
  const history=(person.achievementHistory||[]).slice().sort((a,b)=>String(b.month).localeCompare(String(a.month))||String(a.scope).localeCompare(String(b.scope)));
  const historyRows=history.map(h=>`<div><span>${periodShortLabel(h.month)}</span><strong>${h.title||h.note}</strong><small>${money(h.kpi)}</small></div>`).join("");
  return `<div class="panel employee-coef-panel employee-achievement-panel"><div class="panel-head"><div><h3>Lịch sử thành tích</h3><div class="panel-sub">Top công ty, team và khu vực theo Doanh thu KPI</div></div></div><div class="coef-timeline">${historyRows||'<div class="collection-empty">Chưa có lịch sử thành tích</div>'}</div></div>`;
}
function employeeKpiRulesTable(person){
  const current=toNumber(person.salaryCoef);
  const coefs=[...new Set([...Object.keys(kpiSettings.raiseRules),...Object.keys(kpiSettings.maintainRules)])].sort((a,b)=>toNumber(a)-toNumber(b));
  const rows=coefs.map(coef=>{
    const rule=kpiSettings.raiseRules[coef]||{};
    const maintain=kpiSettings.maintainRules[coef]||{};
    const active=toNumber(coef)===current;
    const raiseMonths=rule.next?(toNumber(coef)===.6&&toNumber(rule.next)===.7?HSL_06_TO_07_REVIEW_MONTHS:KPI_REVIEW_MONTHS):0;
    return `<tr class="${active?"is-current-rule":""}"><td><strong>${fmtCoef(coef)}</strong></td><td>${rule.next?fmtCoef(rule.next):"Tối đa"}</td><td class="money">${rule.threshold?money(rule.threshold):"-"}</td><td>${raiseMonths?`${raiseMonths} tháng`:"-"}</td><td class="money">${maintain.threshold?money(maintain.threshold):""}</td><td>${KPI_REVIEW_MONTHS} tháng</td><td>${active?'<span class="badge gold">Đang áp dụng</span>':toNumber(coef)===.7?'<span class="badge gray">Hệ số tối đa</span>':""}</td></tr>`;
  }).join("");
  return `<div class="panel employee-rule-panel"><div class="panel-head"><div><h3>Bảng KPI để tăng Hệ Số Lương</h3><div class="panel-sub">Điều kiện xét tăng và duy trì hệ số hiện tại</div></div></div><div class="table-wrap"><table class="data-table employee-rule-table"><thead><tr><th>HSL hiện tại</th><th>HSL phấn đấu</th><th>KPI cần đạt</th><th>Giai đoạn xét</th><th>KPI duy trì</th><th>Giai đoạn duy trì</th><th>Ghi chú</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
function employeeOverviewPage(){
  const person=activePerson();
  const pay=payrollForPerson(person);
  const review=hrReviewForPerson(person);
  const bonusTarget=toNumber(kpiSettings.bonusThreshold);
  const bonusProgress=bonusTarget?Math.min(100,Math.round(pay.kpiRevenue/bonusTarget*1000)/10):100;
  const missingRaise=Math.max(0,toNumber(review.threshold)-toNumber(review.currentKpi));
  const raisePct=review.threshold?Math.min(100,Math.round(review.currentKpi/review.threshold*1000)/10):100;
  const raiseRemain=Math.max(0,Math.round((100-raisePct)*10)/10);
  const missingMaintain=Math.max(0,toNumber(review.maintainThreshold)-toNumber(review.maintainKpi));
  const maintainPct=review.maintainThreshold?Math.min(100,Math.round(review.maintainKpi/review.maintainThreshold*1000)/10):100;
  const maintainRemain=Math.max(0,Math.round((100-maintainPct)*10)/10);
  const bonusMessage=pay.kpiBonus?`Chúc mừng bạn đạt KPI thưởng ${money(kpiSettings.bonusThreshold)}, phần thưởng là ${money(kpiSettings.bonusAmount)}.`:`Bạn đạt ${bonusProgress}% KPI thưởng, cần thêm ${money(Math.max(0,bonusTarget-pay.kpiRevenue))} để nhận thưởng ${money(kpiSettings.bonusAmount)}.`;
  const raiseTarget=review.nextCoef?`hệ số lương ${fmtCoef(review.current)}-${fmtCoef(review.nextCoef)}`:"";
  const raiseMessage=review.nextCoef&&review.threshold
    ? review.canIncrease
      ? `Bạn đã hoàn thành 100% KPI phấn đấu, còn lại 0% - ${money(0)} để tăng ${raiseTarget}.`
      : `Bạn đã hoàn thành ${raisePct}% KPI phấn đấu, còn lại ${raiseRemain}% - ${money(missingRaise)} để tăng ${raiseTarget}.`
    : "";
  const maintainDone=review.maintainThreshold?toNumber(review.maintainKpi)>=toNumber(review.maintainThreshold):review.maintainQualified;
  const maintainMessage=maintainDone
    ? `Bạn đã hoàn thành 100% KPI duy trì, còn lại 0% - ${money(0)}.`
    : `Bạn đã hoàn thành ${maintainPct}% KPI duy trì, còn lại ${maintainRemain}% - ${money(missingMaintain)}.`;
  const achievements=employeeAchievements(person);
  syncAchievementHistory(person,achievements);
  const achievementLines=achievements.map(a=>`Chúc mừng bạn đạt ${a.title} - ${money(a.kpi)}.`);
  const profile=`<div class="employee-profile panel blue-profile"><div class="employee-profile-main"><div class="person-avatar">${initials(person.name)}</div><div><h2>${person.name}</h2></div></div><div class="employee-profile-grid"><div><span>Mã nhân viên</span><strong>${person.code}</strong></div><div><span>Team</span><strong>${person.team}</strong></div><div><span>Khu vực</span><strong>${person.region}</strong></div><div><span>Hệ số lương</span><strong>${fmtCoef(person.salaryCoef)}</strong></div><div><span>Ngày vào làm</span><strong>${fmtDate(person.startDate)}</strong></div><div><span>Trạng thái</span><strong>${person.employmentStatus||"Đang hoạt động"}</strong></div></div></div>`;
  const kpiLines=[raiseMessage,maintainMessage,...achievementLines].filter(Boolean).map(message=>`<span>${message}</span>`).join("");
  const kpiNotice=`<div class="employee-kpi-notice"><div class="kpi-card kpi-main-card"><div class="label">Doanh thu KPI</div><div class="value">${money(pay.kpiRevenue)}</div></div><div class="panel employee-message-panel"><div><strong>${bonusMessage}</strong>${kpiLines}</div></div></div>`;
  const desktopDashboard=profile+kpiNotice+`<div class="employee-dashboard-grid">${employeeRevenueChart(person)}${employeeCoefTimeline(person)}${employeeAchievementPanel(person)}</div>`+employeeKpiRulesTable(person);
  return saleMobileHome(person,pay,review)+`<div class="role-desktop-dashboard">${desktopDashboard}</div>`;
}
function daysLate(dateValue, graceDays){
  if(!dateValue)return 0;
  const due=new Date(dateValue);
  if(Number.isNaN(due.getTime()))return 0;
  const now=currentAccountingDate();
  return Math.floor((now-due)/86400000)-graceDays;
}
function overdueNotes(tx){
  const notes=[];
  const gdtcLate=daysLate(tx.expectedGdtcDate,15);
  const payLate=daysLate(tx.paymentDueDate,1);
  if(gdtcLate>0&&!tx.actualGdtcDate)notes.push(`Quá hạn GDTC ${gdtcLate} ngày`);
  if(payLate>0&&!isCommissionCollected(tx))notes.push(`Quá hạn thanh toán ${payLate} ngày`);
  return notes;
}
function missingTransactionFields(tx){
  const required=[
    ["dealType","Tình trạng"],
    ["depositDate","Ngày cọc"],
    ["customer","Khách hàng"],
    ["phone","SĐT"],
    ["project","Dự án"],
    ["district","Quận"],
    ["room","Phòng"],
    ["roomPrice","Giá phòng"],
    ["commissionRate","% HH"],
    ["expectedGdtcDate","Ngày GDTC dự kiến"],
    ["employeeCode","Mã NV"],
    ["employee","Nhân sự"],
    ["team","Team"],
    ["region","Khu vực"],
    ["paymentDueDate","Lịch hẹn thanh toán"]
  ];
  return required.filter(([field])=>tx[field]===undefined||tx[field]===null||String(tx[field]).trim()===""||toNumber(tx[field])===0&&["roomPrice","commissionRate"].includes(field)).map(([,label])=>label);
}
function accountantAlertsPage(){
  const tx=scopedAllTransactions();
  const missing=tx.map(x=>({tx:x,notes:missingTransactionFields(x)})).filter(x=>x.notes.length);
  const paymentLate=tx.map(x=>({tx:x,days:daysLate(x.paymentDueDate,1)})).filter(x=>x.days>0&&!isCommissionCollected(x));
  const gdtcLate=tx.map(x=>({tx:x,days:daysLate(x.expectedGdtcDate,15)})).filter(x=>x.days>0&&!x.actualGdtcDate);
  const cards=`<div class="transaction-summary alert-summary"><div><span>Thiếu thông tin</span><strong>${missing.length}</strong><small>Dòng cần bổ sung</small></div><div><span>Quá hạn thanh toán</span><strong>${paymentLate.length}</strong><small>Trên 1 ngày</small></div><div><span>Quá hạn báo GDTC</span><strong>${gdtcLate.length}</strong><small>Trên 15 ngày</small></div></div>`;
  const row=(x,note)=>`<tr><td><strong>${x.id||"-"}</strong></td><td>${x.customer||"-"}</td><td>${x.project||"-"}</td><td>${x.room||"-"}</td><td>${x.employee||"-"}<div class="muted">${x.employeeCode||""}</div></td><td>${x.team||"-"}</td><td>${x.depositDate||"-"}</td><td>${x.expectedGdtcDate||"-"}</td><td>${x.paymentDueDate||"-"}</td><td><span class="badge danger">${note}</span></td></tr>`;
  const table=(title,subtitle,items,key,mapper)=>{
    const pg=paginateRows(key,items);
    return `<div class="panel rank-panel alert-table-panel"><div class="panel-head"><div><h3>${title}</h3><div class="panel-sub">${subtitle}</div></div></div><div class="table-wrap"><table class="rank-table alert-table"><thead><tr><th>Mã GD</th><th>Khách hàng</th><th>Dự án</th><th>Phòng</th><th>Nhân sự</th><th>Team</th><th>Ngày cọc</th><th>GDTC dự kiến</th><th>Hẹn thanh toán</th><th>Cảnh báo</th></tr></thead><tbody>${pg.items.length?pg.items.map(mapper).join(""):`<tr><td colspan="10" class="muted">Không có cảnh báo</td></tr>`}</tbody></table></div>${paginationBar(key,pg)}</div>`;
  };
  return `<div class="section-title"><div><h2>Cảnh báo giao dịch</h2><p>Theo dõi giao dịch thiếu thông tin và các mốc quá hạn của kế toán</p></div></div>${cards}${table("Giao dịch nhập chưa đủ thông tin","Các dòng còn thiếu cột bắt buộc",missing,"alerts.missing",item=>row(item.tx,"Thiếu: "+item.notes.join(", ")))}${table("Giao dịch quá hạn thanh toán trên 1 ngày","Chưa thu hoa hồng sau lịch hẹn thanh toán",paymentLate,"alerts.paymentLate",item=>row(item.tx,`Quá hạn thanh toán ${item.days} ngày`))}${table("Giao dịch quá hạn báo GDTC 15 ngày","Chưa có ngày GDTC thực tế sau ngày dự kiến",gdtcLate,"alerts.gdtcLate",item=>row(item.tx,`Quá hạn GDTC ${item.days} ngày`))}`;
}
function htmlEscape(value){
  return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function receiptDefaultDate(){
  const d=currentAccountingDate();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function receiptDateText(value){
  const raw=value||receiptDefaultDate();
  const [year,month,day]=raw.split("-").map(Number);
  if(!year||!month||!day)return "Hồ Chí Minh, Ngày: ....../....../......";
  return `Hồ Chí Minh, ngày ${String(day).padStart(2,"0")} tháng ${String(month).padStart(2,"0")} năm ${year}`;
}
function formatReceiptPercent(value){
  const number=toNumber(value);
  if(!number)return "";
  const percent=number<=1?number*100:number;
  return `${Math.round(percent*100)/100}`.replace(".",",")+"%";
}
function receiptBankCode(){
  const bank=normalizeCatalogKey(state.receiptBank);
  if(bank.includes("vietin")||bank.includes("cong thuong"))return "ICB";
  if(bank.includes("vietcom")||bank.includes("ngoai thuong"))return "VCB";
  if(bank.includes("techcom"))return "TCB";
  if(bank.includes("mb bank")||bank==="mb"||bank.includes("quan doi"))return "MB";
  if(bank.includes("acb"))return "ACB";
  if(bank.includes("bidv"))return "BIDV";
  return "ICB";
}
function receiptQrUrl(amount,receiptNo){
  const account=String(state.receiptAccountNumber||"").replace(/\D/g,"");
  if(!account)return "";
  const info=encodeURIComponent(`THU HH ${receiptNo||""}`.trim());
  const name=encodeURIComponent(state.receiptAccountName||"");
  return `https://img.vietqr.io/image/${receiptBankCode()}-${account}-compact2.png?amount=${Math.round(toNumber(amount))}&addInfo=${info}&accountName=${name}`;
}
function compactMoneyValue(value){
  const n=toNumber(value),abs=Math.abs(n);
  const fmt=v=>String(Math.round(v*10)/10).replace(".",",");
  if(abs>=1000000000)return `${fmt(n/1000000000)} tỷ`;
  if(abs>=1000000)return `${fmt(n/1000000)} tr`;
  return money(n);
}
function mobileBottomNav(){
  if(!currentUser())return "";
  const alertPage=state.role==="accountant"?"alerts":state.role==="hr"?"people":"tracking";
  const items=state.role==="employee"?[
    ["dashboard","⌂","Tổng quan"],
    ["transactions","⇄","Giao dịch"],
    ["customers","☏","Khách"],
    ["payroll","₫","Lương"],
    ["menu","☰","Menu"]
  ]:[
    ["dashboard","⌂","Tổng quan"],
    ["transactions","⇄","Giao dịch"],
    ["payroll","₫","Lương"],
    [alertPage,alertPage==="alerts"?"!":"◎",alertPage==="alerts"?"Cảnh báo":alertPage==="people"?"Nhân sự":"KPI"],
    ["menu","☰","Menu"]
  ];
  return `<nav class="mobile-bottom-nav" aria-label="Điều hướng điện thoại">${items.map(([page,icon,label])=>`<button type="button" class="${page===state.page?"active":""}" ${page==="menu"?"data-mobile-menu=\"true\"":`data-mobile-page="${page}"`}><span>${icon}</span><strong>${label}</strong></button>`).join("")}</nav>`;
}
function ensureMobileLogoutButton(){
  const sidebar=document.querySelector(".sidebar");
  if(!sidebar||sidebar.querySelector("#mobileSidebarLogout"))return;
  sidebar.insertAdjacentHTML("beforeend",`<button class="mobile-sidebar-logout" id="mobileSidebarLogout" type="button">Đăng xuất</button>`);
}
function mobileProgressBar(value,total){
  const pct=total?Math.min(100,Math.round(toNumber(value)/toNumber(total)*100)):0;
  return `<div class="mobile-progress"><i style="width:${pct}%"></i></div>`;
}
function mobileTaskPill(label,count,tone=""){
  return `<button type="button" class="mobile-task-pill ${tone}" data-mobile-page="transactions"><strong>${count}</strong><span>${label}</span></button>`;
}
function saleMobileHome(person,pay,review){
  const tx=scopedTransactions();
  const metrics=transactionMetrics(tx,selectedPayrollMonth());
  const late=tx.filter(x=>overdueNotes(x).length).length;
  const pendingGdtc=tx.filter(x=>isGdtcStatus(x)&&!x.actualGdtcDate).length;
  const unpaid=tx.filter(x=>isGdtcStatus(x)&&!isCommissionCollected(x)).length;
  const bonusTarget=toNumber(kpiSettings.bonusThreshold);
  const raiseTarget=toNumber(review.threshold);
  const recent=tx.slice(0,3);
  return `<section class="mobile-role-home sale-home"><div class="mobile-home-hero"><span>Nhân viên sale</span><h2>${htmlEscape(person.name||"Sale")}</h2><p>${htmlEscape(person.code||"")} · ${htmlEscape(person.team||"-")}</p></div><div class="mobile-home-main"><div><span>Doanh thu KPI</span><strong>${compactMoneyValue(pay.kpiRevenue)}</strong>${mobileProgressBar(pay.kpiRevenue,bonusTarget)}<small>Mốc thưởng ${compactMoneyValue(bonusTarget)}</small></div><div><span>Thu nhập sau thuế</span><strong>${compactMoneyValue(pay.netIncome)}</strong><small>${payrollStatusForPerson(person)}</small></div></div><div class="mobile-task-grid">${mobileTaskPill("Quá hạn",late,late?"danger":"")}${mobileTaskPill("Chưa GDTC",pendingGdtc,pendingGdtc?"warn":"")}${mobileTaskPill("Chưa thu HH",unpaid,unpaid?"warn":"")}${mobileTaskPill("Giao dịch",formatDealCount(metrics.dealCount))}</div><div class="mobile-home-section"><div class="mobile-section-head"><strong>Giao dịch gần nhất</strong><button type="button" data-mobile-page="transactions">Xem hết</button></div><div class="mobile-mini-list">${recent.length?recent.map(x=>`<button type="button" data-mobile-page="transactions"><span>${htmlEscape(x.customer||x.project||"-")}</span><strong>${compactMoneyValue(x.netRevenue||x.gdtcRevenue||x.depositRevenue)}</strong><small>${htmlEscape(x.dealType||"")} · ${fmtDate(x.depositDate)||"-"}</small></button>`).join(""):'<div class="mobile-empty compact">Chưa có giao dịch trong phạm vi tài khoản</div>'}</div></div>${raiseTarget?`<div class="mobile-home-section"><div class="mobile-section-head"><strong>KPI tăng hệ số</strong><span>${Math.min(100,Math.round(toNumber(review.currentKpi)/raiseTarget*100))}%</span></div>${mobileProgressBar(review.currentKpi,raiseTarget)}<p>Cần thêm ${compactMoneyValue(Math.max(0,raiseTarget-toNumber(review.currentKpi)))} để đạt mốc HSL tiếp theo.</p></div>`:""}</section>`;
}
function teamManagerMobileHome(){
  const peopleInScope=scopedPeople();
  const tx=scopedTransactions();
  const payrollData=peopleInScope.map(p=>({person:p,pay:payrollForPerson(p),kpi:personGdtcMonthKpiRevenue(p)})).sort((a,b)=>b.kpi-a.kpi);
  const metrics=transactionMetrics(tx,selectedPayrollMonth());
  const paid=metrics.paidNetRevenue;
  const kpi=payrollData.reduce((sum,x)=>sum+x.pay.kpiRevenue,0);
  const late=tx.filter(x=>overdueNotes(x).length).length;
  const unpaid=tx.filter(x=>isGdtcStatus(x)&&!isCommissionCollected(x)).length;
  const active=peopleInScope.filter(p=>isActiveEmploymentStatus(p.employmentStatus)).length;
  return `<section class="mobile-role-home team-home"><div class="mobile-home-hero"><span>Quản lý team</span><h2>${htmlEscape(activeTeam()||"Team")}</h2><p>${active} nhân sự đang hoạt động</p></div><div class="mobile-home-main"><div><span>Doanh thu KPI team</span><strong>${compactMoneyValue(kpi)}</strong><small>${formatDealCount(metrics.dealCount)} giao dịch</small></div><div><span>GDTC đã thu</span><strong>${compactMoneyValue(paid)}</strong><small>Còn ${compactMoneyValue(Math.max(0,metrics.netRevenue-paid))}</small></div></div><div class="mobile-task-grid">${mobileTaskPill("Quá hạn",late,late?"danger":"")}${mobileTaskPill("Chưa thu HH",unpaid,unpaid?"warn":"")}${mobileTaskPill("Nhân sự",active)}${mobileTaskPill("Giao dịch",formatDealCount(metrics.dealCount))}</div><div class="mobile-home-section"><div class="mobile-section-head"><strong>Top sale trong team</strong><button type="button" data-mobile-page="payroll">Xem lương</button></div><div class="mobile-mini-list">${payrollData.slice(0,5).map((x,i)=>`<button type="button" data-mobile-page="payroll"><span>${i+1}. ${htmlEscape(x.person.name||"-")}</span><strong>${compactMoneyValue(x.pay.kpiRevenue)}</strong><small>Thu nhập ${compactMoneyValue(x.pay.netIncome)}</small></button>`).join("")||'<div class="mobile-empty compact">Chưa có nhân sự trong phạm vi team</div>'}</div></div></section>`;
}
function receiptFilteredTransactions(){
  const query=String(state.receiptQuery||"").trim().toLowerCase();
  const ownerQuery=String(state.receiptOwnerQuery||"").trim().toLowerCase();
  const roomQuery=String(state.receiptRoomQuery||"").trim().toLowerCase();
  return scopedAllTransactions()
    .filter(x=>!isCanceledTransaction(x))
    .filter(isGdtcStatus)
    .filter(x=>!state.receiptTeam||x.team===state.receiptTeam)
    .filter(x=>!state.receiptRegion||x.region===state.receiptRegion)
    .filter(x=>!roomQuery||String(x.room||"").toLowerCase().includes(roomQuery))
    .filter(x=>!ownerQuery||String(x.ownerInfo||"").toLowerCase().includes(ownerQuery))
    .filter(x=>!query||[x.customer,x.phone,x.project,x.room,x.employee,x.employeeCode,x.team,x.region].some(v=>String(v||"").toLowerCase().includes(query)))
    .sort((a,b)=>String(a.depositDate||"").localeCompare(String(b.depositDate||""))||String(a.customer||"").localeCompare(String(b.customer||""),"vi"));
}
function receiptGroupedTransactions(){
  const map=new Map();
  receiptFilteredTransactions().forEach(tx=>{
    const key=[tx.customer,tx.project,tx.room].map(v=>normalizeCatalogKey(v)).join("|");
    const current=map.get(key);
    if(!current||toNumber(tx.projectCommission)>toNumber(current.projectCommission)){
      map.set(key,{...tx});
    }
  });
  return [...map.values()].sort((a,b)=>String(a.depositDate||"").localeCompare(String(b.depositDate||""))||String(a.customer||"").localeCompare(String(b.customer||""),"vi"));
}
function confirmReceiptSent(){
  const rows=receiptFilteredTransactions();
  if(!rows.length){showToast("Chưa có giao dịch GDTC phù hợp để xác nhận gửi phiếu thu");return}
  const date=state.receiptDate||receiptDefaultDate();
  const keys=new Set(rows.map(tx=>[tx.customer,tx.project,tx.room].map(v=>normalizeCatalogKey(v)).join("|")));
  let count=0;
  transactions.forEach(tx=>{
    const key=[tx.customer,tx.project,tx.room].map(v=>normalizeCatalogKey(v)).join("|");
    if(keys.has(key)&&isGdtcStatus(tx)&&!isCanceledTransaction(tx)){
      tx.receiptSentDate=date;
      count++;
    }
  });
  saveAppData();
  commissionReceiptsPageUpdate("receiptQuery");
  showToast(`Đã cập nhật ngày gửi phiếu thu cho ${count} dòng giao dịch`);
}
function commissionReceiptsPage(){
  const rows=receiptGroupedTransactions();
  const source=scopedAllTransactions();
  const unique=field=>[...new Set(source.map(x=>x[field]).filter(Boolean))].sort((a,b)=>String(a).localeCompare(String(b),"vi"));
  const receiptNo=state.receiptNo||`PT-HH-${selectedPeriodMonth().replace("-","")}`;
  const receiptDate=state.receiptDate||receiptDefaultDate();
  const opt=(items,value,all="Tất cả")=>`<option value="">${all}</option>${items.map(x=>`<option value="${htmlEscape(x)}" ${value===x?"selected":""}>${htmlEscape(x)}</option>`).join("")}`;
  const field=(id,label,value,type="text")=>`<label class="receipt-field"><span>${label}</span><input id="${id}" class="receipt-state-field" data-field="${id}" type="${type}" value="${htmlEscape(value)}"></label>`;
  const totalCommission=rows.reduce((sum,x)=>sum+toNumber(x.projectCommission),0);
  const supportAmount=Math.min(totalCommission,Math.max(0,toNumber(state.receiptSupportAmount)));
  const netCommission=Math.max(0,totalCommission-supportAmount);
  const tableRows=rows.length?rows.map((x,i)=>`<tr><td>${i+1}</td><td>${fmtDate(x.depositDate)}</td><td>${htmlEscape(x.customer||"")}</td><td>${htmlEscape(x.phone||"")}</td><td>${htmlEscape(x.project||"")}</td><td>${htmlEscape(x.room||"")}</td><td>${money(x.roomPrice)}</td><td>${htmlEscape(x.term||"")}</td><td>${formatReceiptPercent(x.commissionRate)}</td><td>${money(x.projectCommission)}</td><td>${htmlEscape(x.dealType||"")}</td><td>${fmtDate(x.actualGdtcDate)}</td></tr>`).join(""):`<tr><td colspan="12" class="receipt-empty-row">Chưa có giao dịch phù hợp với bộ lọc</td></tr>`;
  const qrUrl=receiptQrUrl(netCommission,receiptNo);
  const qrBlock=qrUrl?`<div class="receipt-qr"><img src="${qrUrl}" alt="QR thanh toán"><span>Quét QR thanh toán</span></div>`:"";
  return `<div class="receipt-page"><div class="section-title"><div><h2>Tạo phiếu thu hoa hồng</h2><p>Lập phiếu từ giao dịch GDTC/đã thu hoa hồng, có logo công ty và in/lưu PDF trực tiếp</p></div><div class="section-actions"><button class="btn ghost" id="resetReceiptForm">Reset mẫu</button><button class="btn primary" id="printCommissionReceipt">In / lưu PDF</button></div></div><div class="receipt-layout"><div class="panel receipt-control-panel"><div class="panel-head"><div><h3>Thông tin phiếu</h3></div></div><div class="receipt-form-grid">${field("receiptNo","Số phiếu",receiptNo)}${field("receiptDate","Ngày phiếu",receiptDate,"date")}<label class="receipt-field wide"><span>Kính gửi</span><input id="receiptRecipient" class="receipt-state-field" data-field="receiptRecipient" value="${htmlEscape(state.receiptRecipient)}"></label>${field("receiptCdtSigner","Người ký CĐT",state.receiptCdtSigner)}${field("receiptCompanySigner","Người ký MQHouse",state.receiptCompanySigner)}<label class="receipt-field wide"><span>Ghi chú</span><input id="receiptNote" class="receipt-state-field" data-field="receiptNote" value="${htmlEscape(state.receiptNote)}"></label>${field("receiptSupportAmount","Hỗ trợ khách",state.receiptSupportAmount)}<label class="receipt-field wide"><span>Tên tài khoản</span><input id="receiptAccountName" class="receipt-state-field" data-field="receiptAccountName" value="${htmlEscape(state.receiptAccountName)}"></label>${field("receiptAccountNumber","Số tài khoản",state.receiptAccountNumber)}<label class="receipt-field wide"><span>Ngân hàng</span><input id="receiptBank" class="receipt-state-field" data-field="receiptBank" value="${htmlEscape(state.receiptBank)}"></label></div><div class="receipt-filter-grid"><label class="filter-field"><span>Team</span><select id="receiptTeam">${opt(unique("team"),state.receiptTeam)}</select></label><label class="filter-field"><span>Khu vực</span><select id="receiptRegion">${opt(unique("region"),state.receiptRegion)}</select></label><label class="filter-field"><span>Tìm mã phòng</span><input id="receiptRoomQuery" class="search" value="${htmlEscape(state.receiptRoomQuery)}" placeholder="VD: 205"></label><label class="filter-field"><span>Tìm chủ nhà</span><input id="receiptOwnerQuery" class="search" value="${htmlEscape(state.receiptOwnerQuery)}" placeholder="Tên, SĐT chủ nhà..."></label><label class="filter-field wide"><span>Tìm giao dịch</span><input id="receiptQuery" class="search" value="${htmlEscape(state.receiptQuery)}" placeholder="Khách hàng, dự án, phòng, mã NV..."></label></div><div class="receipt-confirm-row"><button class="btn primary" id="confirmReceiptSent" type="button">Xác nhận đã gửi phiếu thu</button></div></div><div class="receipt-print-area" id="commissionReceiptPrint"><div class="receipt-sheet"><header class="receipt-header"><div class="receipt-company"><img src="assets/mq-logo-receipt.png" alt="MQHouse"><div><strong>CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ</strong><span>MQHOUSE GROUP</span></div></div><div class="receipt-date">${receiptDateText(receiptDate)}</div></header><section class="receipt-title"><h2>PHIẾU ĐỀ NGHỊ THU HOA HỒNG</h2><p>(Theo thỏa thuận hợp đồng dịch vụ cho thuê căn hộ)</p><span>Số: ${htmlEscape(receiptNo)}</span></section><div class="receipt-intro"><p><strong>Kính gửi:</strong> ${htmlEscape(state.receiptRecipient)}</p><p>Căn cứ thỏa thuận môi giới về việc phân phối phòng cho thuê các dự án. Sau khi khách hàng đã ký hợp đồng thuê, kính đề nghị Quý Chủ đầu tư/BQL thanh toán phí dịch vụ cho MQHouse theo danh sách bên dưới.</p></div><table class="receipt-table"><thead><tr><th>STT</th><th>Ngày cọc</th><th>Tên KH</th><th>SĐT</th><th>Dự án</th><th>Mã phòng</th><th>Giá phòng</th><th>Thời hạn</th><th>% HH</th><th>HH dự án</th><th>Tình trạng</th><th>Ngày GDTC</th></tr></thead><tbody>${tableRows}</tbody><tfoot><tr><td colspan="9">Tổng hoa hồng dự án</td><td>${money(totalCommission)}</td><td colspan="2"></td></tr><tr><td colspan="9">Trừ hỗ trợ khách</td><td>${money(supportAmount)}</td><td colspan="2"></td></tr><tr class="receipt-net-row"><td colspan="9">Tổng Thanh Toán</td><td>${money(netCommission)}</td><td colspan="2"></td></tr></tfoot></table><div class="receipt-note"><strong>Note:</strong><span>${htmlEscape(state.receiptNote||"-")}</span></div><section class="receipt-bank"><p>Kính đề nghị Quý Chủ đầu tư chuyển tiền vào tài khoản của chúng tôi theo thông tin sau:</p><ul><li><b>Tên tài khoản:</b> ${htmlEscape(state.receiptAccountName)}</li><li><b>Số tài khoản:</b> ${htmlEscape(state.receiptAccountNumber)}</li><li><b>Ngân hàng:</b> ${htmlEscape(state.receiptBank)}</li></ul>${qrBlock}</section><p class="receipt-thanks">Xin chân thành cảm ơn!</p><footer class="receipt-signatures"><div><strong>ĐẠI DIỆN CĐT</strong><span>${htmlEscape(state.receiptCdtSigner||"")}</span></div><div><strong>CTY TNHH THƯƠNG MẠI DỊCH VỤ MQHOUSE GROUP</strong><em>TỔNG GIÁM ĐỐC</em><span>${htmlEscape(state.receiptCompanySigner)}</span></div></footer></div></div></div></div>`;
}
function transactionPage(){
  const canManageTransactions=state.role==="accountant"||state.role==="director";
  const selectedTransactionMonthLocked=isPayrollMonthLocked(selectedPeriodMonth());
  const canAdd=canManageTransactions&&!selectedTransactionMonthLocked;
  const isEmployeeSale=state.role==="employee";
  const scopeWarning=currentScopeWarning();
  const source=scopedTransactions();
  const unique=field=>[...new Set(source.map(x=>x[field]).filter(Boolean))];
  const data=filteredTransactions();
  const pg=paginateRows("transactions",data);
  const totals=transactionMetrics(data,state.gdtcMonthFilter||selectedPeriodMonth());
  const paidGdtc=totals.paidGdtcRevenue;
  const gdtcVat=totals.gdtcVat;
  const gdtcNet=totals.netRevenue;
  const usePaidTaxCards=isEmployeeSale||state.role==="teamManager";
  const cardVat=usePaidTaxCards?totals.paidVat:gdtcVat;
  const cardNet=usePaidTaxCards?totals.paidNetRevenue:gdtcNet;
  const unpaidGdtc=Math.max(0,totals.gdtcRevenue-paidGdtc);
  const kpiRevenue=gdtcMonthKpiRevenue(data,state.gdtcMonthFilter||selectedPeriodMonth());
  const cell=(x,f,type="text",cls="",extra="")=>{
    const value=x[f]??"";
    return canManageTransactions&&!isTransactionLocked(x)?`<input class="cell-input ${cls}" data-id="${htmlEscape(x.id)}" data-field="${htmlEscape(f)}" type="${type}" value="${htmlEscape(value)}" data-original="${htmlEscape(value)}" ${extra}>`:type==="date"?fmtDate(value):htmlEscape(value);
  };
  const monthCell=x=>x.gdtcMonth?periodShortLabel(x.gdtcMonth):"";
  const districtCell=x=>cell(x,"district","text","","list=\"districtOptions\"");
  const num=(x,f)=>moneyFields.includes(f)?canManageTransactions&&!isTransactionLocked(x)?cell(x,f,"text","num money-input","","").replace(`value="${x[f]??""}"`,`value="${formatMoneyInput(x[f])}"`).replace(`data-original="${x[f]??""}"`,`data-original="${x[f]??""}"`):money(x[f]):cell(x,f,"number","num");
  const select=(x,f,opts)=>{
    const choices=f==="paymentRoute"?[["","Chưa chọn"],...opts.map(o=>[o,o])]:opts.map(o=>[o,o]);
    return canManageTransactions&&!isTransactionLocked(x)?`<select class="cell-input" data-id="${x.id}" data-field="${f}" data-original="${x[f]??""}">${choices.map(([value,label])=>`<option value="${value}" ${x[f]===value?"selected":""}>${label}</option>`).join("")}</select>`:`<span class="badge ${x[f]==="Giao dịch cọc"?"gray":x[f]==="Đã Thu HH"?"":"gold"}">${x[f]}</span>`;
  };
  const filterSelect=(id,label,value,opts)=>`<label class="filter-field"><span>${label}</span><select id="${id}"><option value="">Tất cả</option>${opts.map(o=>{const val=Array.isArray(o)?o[0]:o,text=Array.isArray(o)?o[1]:o;return `<option value="${val}" ${value===val?"selected":""}>${text}</option>`}).join("")}</select></label>`;
  const gdtcSplit=`<div class="summary-split"><small><em>Đã thu</em><b>${moneyInline(paidGdtc)}</b></small><small><em>Chưa thu</em><b>${moneyInline(unpaidGdtc)}</b></small></div>`;
  const totalCards=isEmployeeSale
    ?`<div class="transaction-summary transaction-summary-7 employee-transaction-summary"><div><span>Tổng giao dịch</span><strong>${formatDealCount(totals.dealCount)}</strong></div><div><span>Doanh thu cọc</span><strong>${money(totals.depositRevenue)}</strong></div><div><span>Doanh thu GDTC</span><strong>${money(totals.gdtcRevenue)}</strong></div><div><span>Doanh thu GDTC đã thu</span><strong>${money(paidGdtc)}</strong><small>Còn lại ${money(unpaidGdtc)}</small></div><div><span>VAT</span><strong>${money(cardVat)}</strong></div><div><span>Doanh thu sau VAT</span><strong>${money(cardNet)}</strong></div><div><span>Doanh thu KPI</span><strong>${money(kpiRevenue)}</strong><small>Theo tháng GDTC ${periodShortLabel(selectedPeriodMonth())}</small></div></div>`
    :`<div class="transaction-summary transaction-summary-6"><div><span>Tổng giao dịch</span><strong>${formatDealCount(totals.dealCount)}</strong></div><div><span>Doanh thu cọc</span><strong>${money(totals.depositRevenue)}</strong></div><div><span>Doanh thu GDTC</span><strong>${money(totals.gdtcRevenue)}</strong></div><div><span>Thu hoa hồng</span>${gdtcSplit}</div><div><span>VAT</span><strong>${money(cardVat)}</strong></div><div><span>Doanh thu sau VAT</span><strong>${money(cardNet)}</strong></div></div>`;
  const alerts=data.map(x=>({tx:x,notes:overdueNotes(x)})).filter(x=>x.notes.length);
  const scopeWarningBlock=scopeWarning?`<div class="overdue-bar"><span>${scopeWarning}. Vào trang Tài khoản để gắn đúng phạm vi trước khi xem giao dịch.</span></div>`:"";
  const payrollLockBlock=selectedTransactionMonthLocked?`<div class="overdue-bar"><span>Kỳ ${periodShortLabel(selectedPeriodMonth())} đã chốt lương. Muốn sửa giao dịch, kế toán cần mở lại trạng thái Chưa chốt ở Bảng lương - KPI Sale.</span></div>`:"";
  const alertBlock=alerts.length?`<div class="overdue-bar">${alerts.slice(0,4).map(a=>`<span>${a.tx.customer||a.tx.project}: ${a.notes.join(", ")}</span>`).join("")}${alerts.length>4?`<span>+${alerts.length-4} giao dịch khác</span>`:""}</div>`:"";
  const monthOptions=selectableMonths().map(m=>[m,periodShortLabel(m)]);
  const monthFilter=filterSelect("gdtcMonthFilter","Tháng GDTC",state.gdtcMonthFilter,monthOptions);
  const ownerFilter=`<label class="filter-field"><span>Tìm chủ nhà</span><input id="ownerQuery" type="text" value="${htmlEscape(state.ownerQuery)}" placeholder="Tên, SĐT chủ nhà..."></label>`;
  const hidePaymentRouteColumn=isEmployeeSale||state.role==="teamManager";
  const paymentRouteHeader=hidePaymentRouteColumn?"":"<th>Thu Tiền</th>";
  const paymentRouteCell=x=>hidePaymentRouteColumn?"":`<td>${select(x,"paymentRoute",paymentRouteOptions())}</td>`;
  const quickFilters=isEmployeeSale||state.role==="teamManager"
    ?`<div class="mobile-quick-filters"><button type="button" class="${!state.statusFilter&&!state.overdueFilter?"active":""}" data-mobile-tx-filter="all">Tất cả</button><button type="button" class="${state.statusFilter==="Giao dịch cọc"?"active":""}" data-mobile-tx-filter="deposit">Chưa GDTC</button><button type="button" class="${state.statusFilter==="GDTC"?"active":""}" data-mobile-tx-filter="gdtc">Chưa thu HH</button><button type="button" class="${state.overdueFilter?"active":""}" data-mobile-tx-filter="late">Quá hạn</button></div>`
    :"";
  const filterBar=isEmployeeSale||state.role==="teamManager"
    ?`${ownerFilter}${monthFilter}${filterSelect("statusFilter","Tình trạng",state.statusFilter,dealTypes)}${filterSelect("overdueFilter","Quá hạn",state.overdueFilter,[["gdtc","Quá hạn GDTC"],["payment","Quá hạn thanh toán"]])}`
    :state.role==="regionManager"
    ?`${ownerFilter}${filterSelect("teamFilter","Team",state.teamFilter,unique("team"))}${monthFilter}${filterSelect("statusFilter","Tình trạng",state.statusFilter,dealTypes)}${filterSelect("thuMoneyFilter","Thu tiền",state.thuMoneyFilter,paymentRouteOptions())}${filterSelect("overdueFilter","Quá hạn",state.overdueFilter,[["gdtc","Quá hạn GDTC"],["payment","Quá hạn thanh toán"]])}`
    :`${ownerFilter}${filterSelect("teamFilter","Team",state.teamFilter,unique("team"))}${filterSelect("regionFilter","Khu vực",state.regionFilter,unique("region"))}${monthFilter}${filterSelect("statusFilter","Tình trạng",state.statusFilter,dealTypes)}${filterSelect("thuMoneyFilter","Thu tiền",state.thuMoneyFilter,paymentRouteOptions())}<label class="filter-field"><span>Ngày thu</span><input id="collectionDateFilter" type="date" value="${state.collectionDateFilter}"></label>${filterSelect("overdueFilter","Quá hạn",state.overdueFilter,[["gdtc","Quá hạn GDTC"],["payment","Quá hạn thanh toán"]])}`;
  const mobileCards=`<div class="mobile-card-list transaction-mobile-list">${pg.items.length?pg.items.map(x=>{const notes=overdueNotes(x);return `<article class="mobile-record-card ${notes.length?"is-overdue":""}"><div class="mobile-record-head"><div><strong>${canManageTransactions&&!isTransactionLocked(x)?cell(x,"customer"):htmlEscape(x.customer||"-")}</strong><span>${htmlEscape(x.project||"-")} · Phòng ${htmlEscape(x.room||"-")}</span></div>${select(x,"dealType",dealTypes)}</div><div class="mobile-money-row"><div><span>GDTC đã thu</span><strong>${compactMoneyValue(isCommissionCollected(x)?x.netRevenue:0)}</strong></div><div><span>DT KPI</span><strong>${compactMoneyValue(x.netRevenue)}</strong></div><div><span>HH dự án</span><strong>${compactMoneyValue(x.projectCommission)}</strong></div></div>${notes.length?`<div class="mobile-alert">${notes.join(" · ")}</div>`:""}<div class="mobile-detail-grid"><label><span>Ngày cọc</span>${cell(x,"depositDate","date")}</label><label><span>Tiền cọc</span>${num(x,"deposit")}</label><label><span>Thời hạn</span>${num(x,"term")}</label><label><span>Chủ nhà</span>${cell(x,"ownerInfo")}</label><label><span>GDTC thực tế</span>${cell(x,"actualGdtcDate","date")}</label><label><span>Mã NV</span>${cell(x,"employeeCode")}</label><label><span>Nhân sự</span>${cell(x,"employee")}</label><label><span>Team</span>${cell(x,"team")}</label><label><span>Khu vực</span>${cell(x,"region")}</label>${hidePaymentRouteColumn?"":`<label><span>Thu tiền</span>${select(x,"paymentRoute",paymentRouteOptions())}</label>`}<label><span>Hẹn thanh toán</span>${cell(x,"paymentDueDate","date")}</label></div></article>`}).join(""):'<div class="mobile-empty">Không có giao dịch theo bộ lọc hiện tại</div>'}</div>`;
  const transactionActions=canManageTransactions?`<div class="section-actions"><a class="btn ghost" href="templates/import-giao-dich-mau.xlsx" download>File mẫu giao dịch</a>${selectedTransactionMonthLocked?"":'<button class="btn ghost" id="importTransactionsCsv">Import giao dịch</button><button class="btn danger" id="deleteLastImport">Xóa lô import gần nhất</button><button class="btn danger" id="deleteFilteredTransactions">Xóa giao dịch đang lọc</button>'}<button class="btn ghost" id="exportTransactionsExcel">Xuất Excel giao dịch</button></div>`:"";
  return `<div class="section-title"><div><h2>Danh sách giao dịch</h2><p>${scopeLabel()} · ${data.length} dòng sale độc lập đang hiển thị</p></div>${transactionActions}</div>${totalCards}${quickFilters}<div class="toolbar transaction-toolbar ${isEmployeeSale||state.role==="teamManager"?"mobile-simple-toolbar":""}"><input class="search" id="searchTransactions" placeholder="Tìm khách hàng, dự án, mã NV, nhân sự..." value="${state.query}"><div class="filter-row">${filterBar}</div><div class="toolbar-actions">${canAdd?'<button class="btn primary" data-action="new-transaction">+ Thêm giao dịch</button>':""}</div></div>${scopeWarningBlock}${payrollLockBlock}${alertBlock}${mobileCards}<div class="table-wrap desktop-table-wrap"><table class="data-table transaction-table"><thead><tr><th>Tình trạng</th><th>Ngày cọc</th><th>Khách hàng</th><th>SĐT</th><th>Thông tin chủ nhà</th><th>Dự án</th><th>Quận</th><th>Phòng</th><th>Tiền cọc</th><th>Giá phòng</th><th>Thời hạn</th><th>% HH</th><th>HH dự án</th><th>Hệ số</th><th>DT cọc</th><th>DT GDTC</th><th>VAT</th><th>DT sau VAT</th><th>Ngày GDTC dự kiến</th><th>Ngày GDTC thực tế</th><th>Tháng GDTC</th><th>Ngày thu HH</th><th>Mã sale / cơ cấu</th><th>Mã NV</th><th>Nhân sự</th><th>Team</th><th>Khu vực</th>${paymentRouteHeader}<th class="receipt-sent-header"><span>Ngày gửi</span><span>phiếu thu</span></th><th class="payment-due-header"><span>Lịch hẹn</span><span>thanh toán</span></th><th>Nhắc hạn</th></tr></thead><tbody>${pg.items.map(x=>{const notes=overdueNotes(x);return `<tr class="${notes.length?"is-overdue":""}"><td>${select(x,"dealType",dealTypes)}</td><td>${cell(x,"depositDate","date")}</td><td>${cell(x,"customer")}</td><td>${cell(x,"phone")}</td><td>${cell(x,"ownerInfo")}</td><td>${cell(x,"project")}</td><td>${districtCell(x)}</td><td>${cell(x,"room")}</td><td>${num(x,"deposit")}</td><td>${num(x,"roomPrice")}</td><td>${num(x,"term")}</td><td>${num(x,"commissionRate")}</td><td>${num(x,"projectCommission")}</td><td>${num(x,"ratio")}</td><td>${num(x,"depositRevenue")}</td><td>${num(x,"gdtcRevenue")}</td><td>${num(x,"vat")}</td><td>${num(x,"netRevenue")}</td><td>${cell(x,"expectedGdtcDate","date")}</td><td>${cell(x,"actualGdtcDate","date")}</td><td>${monthCell(x)}</td><td>${cell(x,"commissionDate","date")}</td><td>${cell(x,"saleStructure")}</td><td>${cell(x,"employeeCode")}</td><td>${cell(x,"employee")}</td><td>${cell(x,"team")}</td><td>${cell(x,"region")}</td>${paymentRouteCell(x)}<td class="receipt-sent-cell">${cell(x,"receiptSentDate","date")}</td><td class="payment-due-cell">${cell(x,"paymentDueDate","date")}</td><td>${notes.length?`<span class="badge danger">${notes.join("<br>")}</span>`:""}</td></tr>`}).join("")}</tbody></table></div>${paginationBar("transactions",pg)}`;
}
function peoplePage(){
  const data=scopedPeople();
  if(state.role==="hr"||state.role==="director"){
    const source=filteredHrPeople();
    const pg=paginateRows("people",source);
    const optionList=(opts,value)=>`<option value="">Tất cả</option>${opts.map(o=>`<option value="${o}" ${value===o?"selected":""}>${o}</option>`).join("")}`;
    const actionOptions=["Theo dõi tiếp","Không đạt KPI Cơ Bản, Xem xét Nghỉ Việc","Đề xuất tăng hệ số 0.45 → 0.5","Đề xuất tăng hệ số 0.5 → 0.6","Đề xuất tăng hệ số 0.6 → 0.7"];
    const employmentOptions=["Đang hoạt động","Đã Nghỉ","Chưa mã"];
    const reviews=people.map(hrReviewForPerson);
    const needKpi=reviews.filter(r=>r.under10TwoMonths).length;
    const needRaise=reviews.filter(r=>r.canIncrease).length;
    const newThisMonth=people.filter(p=>hrMonthMatches(p.startDate)).length;
    const resignedThisMonth=people.filter(p=>isResignedEmploymentStatus(p.employmentStatus)&&hrMonthMatches(p.resignedDate)).length;
    const editable=(p,f,type="text",cls="",extra="")=>`<input class="cell-input hr-field ${cls}" data-code="${p.code}" data-field="${f}" type="${type}" value="${p[f]??""}" data-original="${p[f]??""}" ${extra}>`;
    const rowCatalogSelect=(p,field)=>catalogSelect(field,p[field]).replace(`data-field="${field}"`,`data-code="${p.code}" data-field="${field}"`);
    const statusSelect=p=>`<select class="cell-input hr-field" data-code="${p.code}" data-field="employmentStatus" data-original="${p.employmentStatus||"Đang hoạt động"}">${employmentOptions.map(o=>`<option value="${o}" ${(p.employmentStatus||"Đang hoạt động")===o?"selected":""}>${o}</option>`).join("")}</select>`;
    const form=`<div class="panel hr-form-panel"><div class="panel-head"><div><h3>Tạo hồ sơ nhân sự ban đầu</h3><div class="panel-sub">Hồ sơ gốc để kế toán tra cứu bằng mã nhân viên khi nhập giao dịch</div></div></div><form id="hrEmployeeForm" class="hr-form-grid"><label>Ngày vào làm<input name="startDate" type="date" required></label><label>Mã nhân viên<input name="code" placeholder="VD: T999" required></label><label>Họ và tên<input name="name" required></label><label>SĐT nhân sự<input name="phone" placeholder="0909 000 000"></label><label>Ngày tháng năm sinh<input name="birthDate" type="date"></label><label>CCCD<input name="citizenId" required></label><label>STK<input name="bankAccount" required></label><label>Ngân hàng<input name="bank" required></label><label>Team<select name="team" required>${catalogOptions(teamCatalog)}</select></label><label>Khu vực<select name="region" required>${catalogOptions(regionCatalog)}</select></label><label>Hệ Số Lương Hiện Tại<input name="salaryCoef" type="number" min="0" step="0.05" value="0.45" required></label><label>Hình CCCD<input name="cccdBack" type="file" accept="image/*"></label><label>Hình nhân sự<input name="portrait" type="file" accept="image/*"></label><button class="btn primary">Lưu hồ sơ nhân sự</button></form></div>`;
    const filters=`<div class="toolbar transaction-toolbar hr-toolbar"><input class="search" id="hrQuery" placeholder="Tìm mã nhân viên, tên, CCCD, STK..." value="${state.hrQuery}"><div class="filter-row"><label class="filter-field"><span>Team</span><select id="hrTeam">${optionList(teamCatalog,state.hrTeam)}</select></label><label class="filter-field"><span>Khu vực</span><select id="hrRegion">${optionList(regionCatalog,state.hrRegion)}</select></label><label class="filter-field"><span>Tình trạng hoạt động</span><select id="hrEmploymentStatus">${optionList(employmentOptions,state.hrEmploymentStatus)}</select></label><label class="filter-field"><span>Đánh giá</span><select id="hrStatus">${optionList(actionOptions,state.hrStatus)}</select></label><button class="btn primary" id="approveAllHrFiltered">Duyệt tất cả theo bộ lọc</button><button class="btn danger" id="deleteFilteredHr">Xóa nhân sự theo bộ lọc</button></div></div><div class="hr-quick-filters">${[.45,.5,.6,.65,.7].map(c=>`<button class="btn ${String(state.hrCoef)===String(c)?"primary":"ghost"} hr-coef-filter" data-coef="${c}">HSL ${fmtCoef(c)}</button>`).join("")}<button class="btn ${state.hrCoef?"ghost":"primary"} hr-coef-filter" data-coef="">Tất cả HSL</button></div>`;
    const summary=`<div class="transaction-summary"><div><span>Tổng nhân sự</span><strong>${people.length}</strong></div><div><span>Đề xuất tăng hệ số</span><strong>${needRaise}</strong></div><div><span>KPI không đạt</span><strong>${needKpi}</strong></div><div><span>Nhân sự nghỉ</span><strong>${resignedThisMonth}</strong></div><div><span>Nhân sự mới</span><strong>${newThisMonth}</strong></div></div>`;
    const mobileCards=`<div class="mobile-card-list hr-mobile-list">${pg.items.length?pg.items.map(p=>{const r=hrReviewForPerson(p);return `<article class="mobile-record-card"><div class="mobile-record-head"><div><strong>${editable(p,"name")}</strong><span>${p.code} · ${p.team||"-"} · ${p.region||"-"}</span></div><span class="badge ${r.tone}">${r.action}</span></div><div class="mobile-money-row"><div><span>HSL</span><strong>${fmtCoef(p.salaryCoef)}</strong></div><div><span>KPI tháng</span><strong>${compactMoneyValue(r.monthKpi)}</strong></div><div><span>KPI phấn đấu</span><strong>${compactMoneyValue(r.threshold)}</strong></div></div><div class="mobile-detail-grid"><label><span>Mã NV</span>${editable(p,"code","text","hr-code-input")}</label><label><span>Ngày vào</span>${editable(p,"startDate","date","hr-date-input")}</label><label><span>SĐT</span>${editable(p,"phone")}</label><label><span>Team</span>${rowCatalogSelect(p,"team")}</label><label><span>Khu vực</span>${rowCatalogSelect(p,"region")}</label><label><span>Trạng thái</span>${statusSelect(p)}</label></div><div class="mobile-card-actions">${r.canIncrease?`<button class="btn primary hr-approve" data-code="${p.code}">Duyệt tăng HSL</button>`:""}<button class="btn ghost hr-history" data-code="${p.code}">Lịch sử</button><button class="btn ghost hr-delete" data-code="${p.code}">Xóa</button></div></article>`}).join(""):'<div class="mobile-empty">Không có nhân sự theo bộ lọc hiện tại</div>'}</div>`;
    const table=`<div class="table-wrap"><table class="data-table hr-table"><thead><tr><th>Mã NV</th><th>Nhân sự</th><th>Ngày vào làm</th><th>SĐT</th><th>Ngày sinh</th><th>CCCD</th><th>STK</th><th>Ngân hàng</th><th>Team</th><th>Khu vực</th><th>HSL Hiện Tại</th><th>HSL Phấn Đấu</th><th>KPI phấn đấu</th><th>Doanh Thu KPI</th><th>Tình trạng hoạt động</th><th>Đánh giá</th><th>Duyệt</th><th>Hình CCCD</th><th>Hình nhân sự</th><th>Thao tác</th></tr></thead><tbody>${pg.items.map(p=>{const r=hrReviewForPerson(p);return `<tr><td>${editable(p,"code","text","hr-code-input")}</td><td class="hr-person-cell"><strong>${editable(p,"name")}</strong></td><td>${editable(p,"startDate","date","hr-date-input")}</td><td>${editable(p,"phone")}</td><td>${editable(p,"birthDate","date","hr-date-input")}</td><td>${editable(p,"citizenId")}</td><td>${editable(p,"bankAccount")}</td><td>${editable(p,"bank")}</td><td>${rowCatalogSelect(p,"team")}</td><td>${rowCatalogSelect(p,"region")}</td><td><input class="cell-input num hr-coef hsl-input" data-code="${p.code}" value="${fmtCoef(p.salaryCoef)}"></td><td class="hsl-cell"><strong>${r.nextCoef?fmtCoef(r.nextCoef):"Tối đa"}</strong></td><td class="money">${r.threshold?money(r.threshold):""}</td><td class="money">${money(r.monthKpi)}</td><td>${statusSelect(p)}</td><td><span class="badge ${r.tone}">${r.action}</span><div class="muted">Giai đoạn xét: ${compactPeriodRange(r.displayMonths)}</div></td><td>${r.canIncrease?`<button class="btn primary hr-approve" data-code="${p.code}">Duyệt</button>`:`<span class="badge gray">${r.status}</span>`}</td><td>${editable(p,"cccdBack")}</td><td>${editable(p,"portrait")}</td><td><div class="hr-row-actions"><button class="btn ghost hr-history" data-code="${p.code}">Lịch sử</button><button class="btn ghost hr-delete" data-code="${p.code}">Xóa</button></div></td></tr>`}).join("")}</tbody></table></div>`;
    return `<div class="section-title"><div><h2>Hành chính nhân sự</h2><p>Tạo hồ sơ gốc, quản trị KPI tháng và đẩy thông tin qua kế toán bằng mã nhân viên</p></div><div class="section-actions"><a class="btn ghost" href="templates/import-nhan-su-mau.xlsx" download>File mẫu nhân sự</a><button class="btn ghost" id="importHrCsv">Import nhân sự</button><button class="btn ghost" id="exportHrExcel">Xuất dữ liệu kế toán</button></div></div>${summary}${form}${filters}${mobileCards}<div class="desktop-table-wrap">${table}</div>${paginationBar("people",pg)}`;
  }
  return `<div class="section-title"><div><h2>Nhân sự trong phạm vi phụ trách</h2><p>${data.length} hồ sơ có dữ liệu tháng 6</p></div>${state.role==="accountant"||state.role==="director"?'<button class="btn ghost">Xuất danh sách</button>':""}</div><div class="grid people-grid">${data.map(p=>`<div class="person-card"><div class="person-head"><div class="person-avatar">${initials(p.name)}</div><div><h4>${p.name}</h4><p>${p.code} · ${p.team}</p></div></div><div class="person-stats"><div><span>Doanh thu</span><strong>${money(p.revenue)}</strong></div><div><span>Thu nhập</span><strong>${money(p.income)}</strong></div><div><span>Giao dịch</span><strong>${p.deals}</strong></div><div><span>Trạng thái</span><strong class="badge">${p.status}</strong></div></div></div>`).join("")}</div>`;
}
function payrollPage(){
  if(state.role==="employee"){
    const person=activePerson();
    const pay=payrollForPerson(person);
    const status=payrollStatusForPerson(person);
    const m=employeeMonthMetrics(person,selectedPayrollMonth());
    const rows=[
      {group:"Doanh thu & KPI"},
      {label:"Doanh thu GDTC đã thu",value:money(m.paidGdtcRevenue),tone:"money"},
      {label:"VAT",value:money(m.paidVat),tone:"tax"},
      {label:"Doanh thu sau VAT",value:money(m.paidNetRevenue),tone:"money"},
      {label:"Trừ doanh thu",value:pay.revenueDeduction?money(pay.revenueDeduction):money(0),tone:"tax"},
      {label:"Ứng lương",value:pay.salaryAdvance?money(pay.salaryAdvance):money(0),tone:"tax"},
      {label:"Doanh thu KPI",value:money(pay.kpiRevenue),tone:"highlight"},
      {label:"Thưởng",value:pay.kpiBonus?money(pay.kpiBonus):money(0),tone:"bonus"},
      {group:"Lương & thanh toán"},
      {label:"Lương trước thuế",value:money(pay.incomeBeforeTax),tone:"money"},
      {label:"Thuế TNCN",value:pay.tax?money(pay.tax):money(0),tone:"tax"},
      {label:"Thu nhập sau thuế",value:money(pay.netIncome),tone:"total"},
      {label:"Trạng thái",value:status,tone:"status"}
    ];
    const rowHtml=rows.map(row=>row.group?`<tr class="payroll-group-row"><td colspan="2">${row.group}</td></tr>`:`<tr class="${row.tone==="total"?"payroll-total-row":""}"><td><strong>${row.label}</strong></td><td class="payroll-value ${row.tone||""}">${row.value}</td></tr>`).join("");
    return `<div class="section-title"><div><h2>Bảng lương & KPI ${periodShortLabel(selectedPayrollMonth())}</h2><p>Chỉ hiển thị dữ liệu theo mã nhân viên ${person.code}</p></div><button class="btn ghost" id="downloadPayslip">Tải phiếu lương</button></div><div class="panel employee-payroll-card redesigned-payroll"><div class="employee-payroll-head payroll-slip-head"><div class="payroll-title-block"><p class="eyebrow">PHIẾU LƯƠNG CÁ NHÂN</p><h3>${person.name} - ${person.code}</h3><span>Team: ${person.team} - Khu Vực: ${person.region}</span></div><div class="payroll-net-box payroll-coef-box"><span>Hệ Số Lương</span><strong>${fmtCoef(pay.salaryCoef)}</strong></div></div><div class="table-wrap employee-payroll-wrap"><table class="data-table employee-payroll-table"><thead><tr><th>Thông tin</th><th>Giá trị</th></tr></thead><tbody>${rowHtml}</tbody></table></div></div>`;
  }
  const source=scopedPeople();
  const data=payrollFilterPeople(source);
  const pg=paginateRows("payroll",data);
  const unique=field=>[...new Set(source.map(x=>x[field]).filter(Boolean))];
  const optionList=(opts,value)=>`<option value="">Tất cả</option>${opts.map(o=>`<option value="${o}" ${value===o?"selected":""}>${o}</option>`).join("")}`;
  const statusOptions=["Chưa chốt","Đã chốt lương","Đã thanh toán lương"];
  const canEditPayroll=state.role==="accountant"||state.role==="director";
  const searchControl=`<label><span>Mã NV / tên</span><input id="payrollCodes" placeholder="Tìm mã nhân viên hoặc tên" value="${state.payrollCodes}"></label>`;
  const teamControl=`<label><span>Team</span><select id="payrollTeam">${optionList(unique("team"),state.payrollTeam)}</select></label>`;
  const regionControl=`<label><span>Khu vực</span><select id="payrollRegion">${optionList(unique("region"),state.payrollRegion)}</select></label>`;
  const statusControl=`<label><span>Trạng thái</span><select id="payrollStatusFilter">${optionList(statusOptions,state.payrollStatusFilter)}</select></label>`;
  const payrollControls=[];
  if(state.role==="teamManager")payrollControls.push(searchControl);
  else if(state.role==="regionManager")payrollControls.push(searchControl,teamControl);
  else if(state.role==="accountant")payrollControls.push(searchControl,teamControl,regionControl,statusControl,`<button class="btn primary" id="closePayrollFiltered">Đã chốt lương</button><button class="btn ghost" id="resetPayrollFiltered">Reset theo bộ lọc</button>`);
  else if(state.role==="director")payrollControls.push(searchControl,teamControl,regionControl,statusControl,`<button class="btn primary" id="payPayrollFiltered">Đã thanh toán lương</button>`);
  const controls=payrollControls.length?`<div class="payroll-actions">${payrollControls.join("")}</div>`:"";
  const limitPayrollKpiToPeople=Boolean(state.payrollCodes.trim()||state.payrollStatusFilter);
  const visiblePayrollCodes=new Set(data.map(p=>p.code).filter(Boolean));
  const payrollKpiTx=scopedAllTransactions()
    .filter(x=>x.gdtcMonth===selectedPayrollMonth())
    .filter(x=>!state.payrollTeam||sameCatalogValue(x.team,state.payrollTeam))
    .filter(x=>!state.payrollRegion||sameCatalogValue(x.region,state.payrollRegion))
    .filter(x=>!limitPayrollKpiToPeople||visiblePayrollCodes.has(x.employeeCode));
  const payrollSummary=data.reduce((sum,p)=>{const pay=payrollForPerson(p);sum.paidGdtc+=pay.paidGdtcAfterVat;sum.income+=pay.incomeBeforeTax;sum.tax+=pay.tax;sum.net+=pay.netIncome;return sum},{paidGdtc:0,kpi:gdtcMonthKpiRevenue(payrollKpiTx),income:0,tax:0,net:0});
  const summary=`<div class="transaction-summary payroll-summary"><div><span>Doanh Thu GDTC đã thu</span><strong>${money(payrollSummary.paidGdtc)}</strong></div><div><span>Doanh Thu KPI</span><strong>${money(payrollSummary.kpi)}</strong></div><div><span>Thu nhập</span><strong>${money(payrollSummary.income)}</strong></div><div><span>Thuế TNCN</span><strong>${money(payrollSummary.tax)}</strong></div><div><span>Thu nhập sau thuế</span><strong>${money(payrollSummary.net)}</strong></div></div>`;
  const mobileCards=`<div class="mobile-card-list payroll-mobile-list">${pg.items.length?pg.items.map(p=>{const pay=payrollForPerson(p),status=payrollStatusForPerson(p);return `<article class="mobile-record-card"><div class="mobile-record-head"><div><strong>${p.name}</strong><span>${p.code} · ${p.team||"-"} · ${p.region||"-"}</span></div><span class="badge payroll-status ${status==="Chưa chốt"?"gray":status==="Đã thanh toán lương"?"":"gold"}">${status}</span></div><div class="mobile-money-row"><div><span>KPI</span><strong>${compactMoneyValue(pay.kpiRevenue)}</strong></div><div><span>Thu nhập</span><strong>${compactMoneyValue(pay.incomeBeforeTax)}</strong></div><div><span>Sau thuế</span><strong>${compactMoneyValue(pay.netIncome)}</strong></div></div><div class="mobile-detail-grid"><label><span>GDTC đã thu</span><strong>${money(pay.paidGdtcAfterVat)}</strong></label><label><span>Thuế TNCN</span><strong>${money(pay.tax)}</strong></label><label><span>HSL</span><strong>${fmtCoef(pay.salaryCoef)}</strong></label><label><span>Giao dịch</span><strong>${formatDealCount(pay.deals)}</strong></label>${canEditPayroll?`<label><span>Trừ doanh thu</span><input class="cell-input num payroll-deduction" data-code="${p.code}" type="number" placeholder="Nhập thêm" value="${pay.revenueDeduction||""}"></label><label><span>Ứng lương</span><input class="cell-input num payroll-advance" data-code="${p.code}" type="number" placeholder="Nhập thêm" value="${pay.salaryAdvance||""}"></label>`:""}</div></article>`}).join(""):'<div class="mobile-empty">Không có nhân sự theo bộ lọc lương hiện tại</div>'}</div>`;
  const exportButtons=["employee","teamManager"].includes(state.role)?"":'<div class="section-actions"><button class="btn ghost" id="exportPayrollExcel">Xuất Excel lương KPI</button><button class="btn primary" id="exportBankPayrollExcel">Xuất File Lương Ngân Hàng</button></div>';
  return `<div class="section-title"><div><h2>Bảng lương & KPI</h2><p>${scopeLabel()} · Kỳ ${periodShortLabel(selectedPayrollMonth())} · ${data.length} nhân sự đang hiển thị</p></div>${exportButtons}</div>${controls}${summary}${mobileCards}<div class="table-wrap desktop-table-wrap"><table class="data-table payroll-table"><thead><tr><th>Nhân sự</th><th>STK</th><th>Ngân hàng</th><th>Team</th><th>Khu vực</th><th>Doanh thu cọc</th><th>DT GDTC</th><th>DT GDTC đã thu</th><th>Trừ Doanh thu</th><th>Ứng lương</th><th>Thưởng KPI</th><th>Thu nhập tháng</th><th>Thuế TNCN</th><th>Thu nhập sau thuế</th><th>Doanh thu KPI</th><th>Hệ số lương</th><th>Giao dịch</th><th>Trạng thái</th></tr></thead><tbody>${pg.items.map(p=>{const pay=payrollForPerson(p),status=payrollStatusForPerson(p);return `<tr><td><strong>${p.name}</strong><div class="muted">${p.code}</div></td><td>${p.bankAccount||""}</td><td>${p.bank||""}</td><td>${p.team}</td><td>${p.region||""}</td><td class="money">${money(pay.depositRevenue)}</td><td class="money">${money(pay.gdtcAfterVat)}</td><td class="money">${money(pay.paidGdtcAfterVat)}</td><td>${canEditPayroll?`<input class="cell-input num payroll-deduction" data-code="${p.code}" type="number" placeholder="Nhập thêm" value="${pay.revenueDeduction||""}">`:money(pay.revenueDeduction)}</td><td>${canEditPayroll?`<input class="cell-input num payroll-advance" data-code="${p.code}" type="number" placeholder="Nhập thêm" value="${pay.salaryAdvance||""}">`:money(pay.salaryAdvance)}</td><td class="money">${pay.kpiBonus?money(pay.kpiBonus):""}</td><td class="money">${money(pay.incomeBeforeTax)}</td><td class="money">${pay.tax?money(pay.tax):""}</td><td class="money">${money(pay.netIncome)}</td><td class="money">${money(pay.kpiRevenue)}</td><td>${pay.salaryCoef}</td><td>${formatDealCount(pay.deals)}</td><td><span class="badge payroll-status ${status==="Chưa chốt"?"gray":status==="Đã thanh toán lương"?"":"gold"}">${status}</span></td></tr>`}).join("")}</tbody></table></div>${paginationBar("payroll",pg)}`;
}

function payrollRowsCard(title,subtitle,person,rows,rightLabel,rightValue){
  const hasPercent=rows.some(row=>row.percent!==undefined);
  const rowHtml=rows.map(row=>row.group?`<tr class="payroll-group-row"><td colspan="${hasPercent?3:2}">${row.group}</td></tr>`:`<tr class="${row.tone==="total"?"payroll-total-row":""}"><td><strong>${row.label}</strong></td><td class="payroll-value ${row.tone||""}">${row.value}</td>${hasPercent?`<td class="payroll-value percent">${row.percent??""}</td>`:""}</tr>`).join("");
  const headBox=rightLabel?`<div class="payroll-net-box payroll-coef-box"><span>${rightLabel}</span><strong>${rightValue}</strong></div>`:"";
  return `<div class="panel employee-payroll-card redesigned-payroll manager-payroll-card"><div class="employee-payroll-head payroll-slip-head"><div class="payroll-title-block"><p class="eyebrow">${title}</p><h3>${person.name} - ${person.code}</h3><span>${subtitle}</span></div>${headBox}</div><div class="table-wrap employee-payroll-wrap"><table class="data-table employee-payroll-table"><thead><tr><th>Thông tin</th><th>Giá trị</th>${hasPercent?"<th>Tỉ lệ %</th>":""}</tr></thead><tbody>${rowHtml}</tbody></table></div></div>`;
}
function managerSalePayroll(p){
  return payrollForPerson(p);
}
function managerSalaryRuleForRevenue(paidGdtc){
  const revenueStep=Math.floor(toNumber(paidGdtc)/1000000)*1000000;
  const rule=[...(managerSalarySettings.rules||[])].sort((a,b)=>toNumber(b.from)-toNumber(a.from)).find(r=>revenueStep>=toNumber(r.from))||{from:0,baseSalary:0,kpiRate:0};
  return {revenueStep,rule};
}
function periodPaidTransactions(){
  return transactions.filter(x=>displayPeriodMonth(x)===selectedPayrollMonth()&&isCommissionCollected(x));
}
function teamPeople(team){
  return people.filter(p=>sameCatalogValue(p.team,team));
}
function allKnownTeams(){
  const list=[];
  const add=team=>{
    if(!team)return;
    if(!list.some(item=>sameCatalogValue(item,team)))list.push(team);
  };
  teamCatalog.forEach(add);
  people.forEach(p=>add(p.team));
  transactions.forEach(x=>add(x.team));
  authUsers.forEach(u=>add(u.team));
  return list;
}
function isCompanyTeam(team){
  return normalizeCatalogKey(team)==="cty";
}
function regionManagerDirectTeams(){
  const selected=Object.values(managerSalarySettings.regionManagerTeams||{}).filter(Boolean);
  const list=[];
  selected.forEach(team=>{if(!list.some(item=>sameCatalogValue(item,team)))list.push(team)});
  return list;
}
function isRegionManagerDirectTeam(team){
  return regionManagerDirectTeams().some(item=>sameCatalogValue(item,team));
}
function teamManagerPayrollTeams(){
  return allKnownTeams().filter(team=>!isCompanyTeam(team)&&!isRegionManagerDirectTeam(team));
}
function regionForTeam(team){
  return teamRegionMap[team]||people.find(p=>sameCatalogValue(p.team,team))?.region||transactions.find(x=>sameCatalogValue(x.team,team))?.region||authUsers.find(u=>sameCatalogValue(u.team,team))?.region||"";
}
function regionPeople(region){
  return people.filter(p=>sameCatalogValue(p.region,region));
}
function transactionsForStaff(staff,source=periodPaidTransactions()){
  const codes=new Set(staff.map(p=>normalizeCatalogKey(p.code)).filter(Boolean));
  return source.filter(x=>codes.has(normalizeCatalogKey(x.employeeCode)));
}
function teamManagerPayrollForTeam(team){
  const staff=teamPeople(team);
  const staffTx=transactionsForStaff(staff);
  const teamTx=periodPaidTransactions().filter(x=>sameCatalogValue(x.team,team));
  const tx=[...new Map([...staffTx,...teamTx].map(x=>[x.id,x])).values()];
  const paidGdtc=tx.reduce((sum,x)=>sum+toNumber(x.netRevenue),0);
  const {revenueStep,rule}=managerSalaryRuleForRevenue(paidGdtc);
  const baseSalary=toNumber(rule.baseSalary);
  const kpiSalary=Math.max(0,Math.round(revenueStep*toNumber(rule.kpiRate)-baseSalary));
  const totalSalary=baseSalary+kpiSalary;
  const tax=totalSalary>=5000000?Math.round(totalSalary*.1):0;
  return {team,staffCount:staff.length,paidGdtc,revenueStep,baseSalary,kpiSalary,totalSalary,tax,netIncome:totalSalary-tax,rule};
}
function teamManagerPayrollForTeamAtMonth(team,month){
  const paidGdtc=periodPaidTransactionsForMonth(month).filter(x=>sameCatalogValue(x.team,team)).reduce((sum,x)=>sum+toNumber(x.netRevenue),0);
  const {revenueStep,rule}=managerSalaryRuleForRevenue(paidGdtc);
  const baseSalary=toNumber(rule.baseSalary);
  const kpiSalary=Math.max(0,Math.round(revenueStep*toNumber(rule.kpiRate)-baseSalary));
  const totalSalary=baseSalary+kpiSalary;
  const tax=totalSalary>=5000000?Math.round(totalSalary*.1):0;
  return {team,staffCount:teamPeople(team).length,paidGdtc,revenueStep,baseSalary,kpiSalary,totalSalary,tax,netIncome:totalSalary-tax,rule};
}
function managerTeamPayroll(){
  return teamManagerPayrollForTeam(activeTeam());
}
function teamManagerPerson(team){
  const value=teamManagerMap[team]||authUsers.find(u=>u.role==="teamManager"&&sameCatalogValue(u.team,team)&&u.status!=="locked")?.employeeCode||"";
  const person=personByCodeOrName(value);
  if(person)return {code:person.code,name:person.name};
  const account=authUsers.find(u=>u.role==="teamManager"&&sameCatalogValue(u.team,team)&&u.status!=="locked");
  if(account)return {code:account.employeeCode||account.username||"",name:account.name||""};
  return {code:value||"",name:value||"Chưa gắn"};
}
function teamManagerKpiPerformance(pay){
  return 100;
}
function teamManagerPerformanceKey(team){
  return normalizeCatalogKey(team)||"__none__";
}
function teamManagerKpiPerformanceForTeam(team){
  const value=teamManagerKpiPerformanceMap[teamManagerPerformanceKey(team)];
  return value===undefined||value===""?100:toNumber(value);
}
function directorTeamManagerPayrollPage(){
  const teams=teamManagerPayrollTeams();
  const rows=teams.map(team=>{
    const manager=teamManagerPerson(team);
    const pay=teamManagerPayrollForTeam(team);
    const region=regionForTeam(team);
    const performance=teamManagerKpiPerformanceForTeam(team);
    const kpiBeforePerformance=pay.kpiSalary;
    const kpiSalary=Math.round(kpiBeforePerformance*performance/100);
    const totalSalary=pay.baseSalary+kpiSalary;
    return {team,region,manager,pay,performance,kpiBeforePerformance,kpiSalary,totalSalary};
  }).filter(row=>(!state.managerPayrollTeam||sameCatalogValue(row.team,state.managerPayrollTeam))&&(!state.managerPayrollRegion||sameCatalogValue(row.region,state.managerPayrollRegion)));
  const totals=rows.reduce((sum,row)=>{sum.revenue+=row.pay.paidGdtc;sum.base+=row.pay.baseSalary;sum.total+=row.totalSalary;sum.kpi+=row.kpiSalary;return sum},{revenue:0,base:0,total:0,kpi:0});
  const teamOptions=teams.map(team=>`<option value="${team}" ${sameCatalogValue(state.managerPayrollTeam,team)?"selected":""}>${team}</option>`).join("");
  const regions=[...regionCatalog];
  teams.map(regionForTeam).filter(Boolean).forEach(region=>{if(!regions.some(item=>sameCatalogValue(item,region)))regions.push(region)});
  const regionOptions=regions.map(region=>`<option value="${region}" ${sameCatalogValue(state.managerPayrollRegion,region)?"selected":""}>${region}</option>`).join("");
  const filters=`<div class="toolbar tracking-toolbar manager-payroll-toolbar"><div class="filter-row"><label class="filter-field">Team<select id="managerPayrollTeam"><option value="">Tất cả</option>${teamOptions}</select></label><label class="filter-field">Khu vực<select id="managerPayrollRegion"><option value="">Tất cả</option>${regionOptions}</select></label><button class="btn ghost" id="clearManagerPayrollFilters">Xóa lọc</button></div></div>`;
  const pg=paginateRows("managerPayroll",rows);
  const body=pg.items.map(row=>`<tr><td><strong>${row.manager.code||""}</strong></td><td><strong>${row.manager.name||""}</strong></td><td>${row.team}</td><td>${row.region||""}</td><td class="money">${money(row.pay.paidGdtc)}</td><td class="money">${money(row.pay.baseSalary)}</td><td class="money">${money(row.kpiSalary)}</td><td class="money">${money(row.totalSalary)}</td><td><span class="percent-input-wrap"><input class="cell-input num manager-kpi-performance" type="number" step="0.1" data-team="${row.team}" data-original="${row.performance}" value="${row.performance}"><span class="muted">%</span></span></td></tr>`).join("");
  const totalRow=rows.length?`<tfoot><tr class="region-total-row"><td><strong>Tổng số</strong></td><td>${rows.length} team</td><td></td><td></td><td class="money">${money(totals.revenue)}</td><td class="money">${money(totals.base)}</td><td class="money">${money(totals.kpi)}</td><td class="money">${money(totals.total)}</td><td></td></tr></tfoot>`:"";
  return `<div class="section-title"><div><h2>Bảng Lương Quản Lý Team ${periodShortLabel(selectedPayrollMonth())}</h2><p>Tất cả team, lương KPI tính theo hiệu suất KPI trong cấu hình lương quản lý team</p></div></div>${filters}<div class="table-wrap manager-payroll-table-wrap"><table class="data-table payroll-table team-manager-director-table"><thead><tr><th>Mã Nhân viên</th><th>Tên</th><th>Team</th><th>Khu vực</th><th>Doanh Thu</th><th>Lương cơ bản</th><th>Lương KPI</th><th>Tổng lương</th><th>Hiệu suất KPI</th></tr></thead><tbody>${body||`<tr><td colspan="9" class="muted">Không có team theo bộ lọc hiện tại</td></tr>`}</tbody>${totalRow}</table></div>${paginationBar("managerPayroll",pg)}`;
}
function regionSettingKey(region){
  return normalizeCatalogKey(region)||"__none__";
}
function regionManagerSettingsFor(region){
  managerSalarySettings.regionRules=managerSalarySettings.regionRules||{};
  managerSalarySettings.regionManagerTeams=managerSalarySettings.regionManagerTeams||{};
  if(managerSalarySettings.companyCost===undefined)managerSalarySettings.companyCost=0;
  const key=regionSettingKey(region);
  if(!managerSalarySettings.regionRules[key]){
    managerSalarySettings.regionRules[key]={regionName:region,regionCost:0,companyCost:0,regionProfitRate:1,companyProfitRate:0,qlkvRate:.05,ceoRate:.02};
  }
  const s=managerSalarySettings.regionRules[key];
  s.regionName=region;
  if(s.regionCost===undefined)s.regionCost=0;
  if(s.projectBringCost===undefined)s.projectBringCost=0;
  if(s.companyCost===undefined)s.companyCost=0;
  if(s.regionProfitRate===undefined)s.regionProfitRate=1;
  if(s.companyProfitRate===undefined)s.companyProfitRate=0;
  if(s.qlkvRate===undefined)s.qlkvRate=.05;
  if(s.ceoRate===undefined)s.ceoRate=.02;
  if(s.qlkvSalaryOverride===undefined)s.qlkvSalaryOverride="";
  if(s.ceoShareOverride===undefined)s.ceoShareOverride="";
  return s;
}
function totalCompanyCostSetting(){
  if(managerSalarySettings.companyCost===undefined)managerSalarySettings.companyCost=0;
  return toNumber(managerSalarySettings.companyCost);
}
function percentValue(value,total){
  return total?`${Math.round(toNumber(value)/toNumber(total)*1000)/10}%`:"0%";
}
function percentInputValue(value){
  return Math.round(toNumber(value)*1000)/10;
}
function teamsForRegion(region){
  return [...new Set([
    ...Object.entries(teamRegionMap||{}).filter(([,r])=>sameCatalogValue(r,region)).map(([team])=>findCatalogMatch(teamCatalog,team)||team),
    ...people.filter(p=>sameCatalogValue(p.region,region)).map(p=>findCatalogMatch(teamCatalog,p.team)||p.team).filter(Boolean)
  ])].sort((a,b)=>a.localeCompare(b,"vi"));
}
function periodPaidTransactionsForMonth(month){
  return transactions.filter(x=>displayPeriodMonth(x)===month&&isCommissionCollected(x));
}
function companyPaidGdtcRevenue(month=selectedPayrollMonth()){
  return periodPaidTransactionsForMonth(month).filter(x=>!sameCatalogValue(x.employeeCode,"CTY")&&!sameCatalogValue(x.team,"CTY")&&!sameCatalogValue(x.region,"CÔNG TY")).reduce((sum,x)=>sum+toNumber(x.netRevenue),0);
}
function teamPaidRevenueForMonth(team,month=selectedPayrollMonth()){
  return periodPaidTransactionsForMonth(month).filter(x=>sameCatalogValue(x.team,team)).reduce((sum,x)=>sum+toNumber(x.netRevenue),0);
}
function qlkvTeamSalaryForTeam(team,month=selectedPayrollMonth()){
  return Math.round(teamPaidRevenueForMonth(team,month)*.08);
}
function regionManagerPayrollForRegion(region,month=selectedPayrollMonth()){
  const settings=regionManagerSettingsFor(region);
  const companyRevenue=companyPaidGdtcRevenue(month);
  const staff=regionPeople(region);
  const monthPaidTx=periodPaidTransactionsForMonth(month);
  const staffTx=transactionsForStaff(staff,monthPaidTx);
  const directRegionTx=monthPaidTx.filter(x=>sameCatalogValue(x.region,region));
  const regionTx=[...new Map([...staffTx,...directRegionTx].map(x=>[x.id,x])).values()];
  const paidGdtc=regionTx.reduce((sum,x)=>sum+toNumber(x.netRevenue),0);
  const saleSalary=staff.reduce((sum,p)=>sum+payrollForPersonAtMonth(p,month).incomeBeforeTax,0);
  const managerTeams=teamsForRegion(region).map(team=>teamManagerPayrollForTeamAtMonth(team,month));
  const managerSalary=managerTeams.reduce((sum,x)=>sum+x.totalSalary,0);
  const qlkvSalary=settings.qlkvSalaryOverride!==""?toNumber(settings.qlkvSalaryOverride):Math.round(paidGdtc*toNumber(settings.qlkvRate));
  const ceoShare=settings.ceoShareOverride!==""?toNumber(settings.ceoShareOverride):Math.round(paidGdtc*toNumber(settings.ceoRate));
  const regionCost=toNumber(settings.regionCost);
  const projectBringCost=toNumber(settings.projectBringCost);
  const companyCost=companyRevenue?Math.round(totalCompanyCostSetting()*paidGdtc/companyRevenue):0;
  const commonProfit=Math.max(0,paidGdtc-saleSalary-managerSalary-qlkvSalary-ceoShare-regionCost-projectBringCost-companyCost);
  const regionProfit=Math.round(commonProfit*toNumber(settings.regionProfitRate));
  const companyProfit=Math.round(commonProfit*toNumber(settings.companyProfitRate));
  const tax=qlkvSalary>=5000000?Math.round(qlkvSalary*.1):0;
  return {region,settings,companyRevenue,paidGdtc,saleSalary,managerTeams,managerSalary,qlkvSalary,ceoShare,regionCost,projectBringCost,companyCost,commonProfit,regionProfit,companyProfit,income:qlkvSalary,tax,netIncome:qlkvSalary-tax};
}
function regionManagerPayrollRows(data,item=null){
  const pctRegion=value=>percentValue(value,data.paidGdtc);
  const payrollItem=item||{region:data.region,user:{name:"",employeeCode:""},person:null,data};
  const split=regionManagerTeamSalarySplit(payrollItem);
  const adjustedRegionProfit=regionManagerAdjustedRegionProfit(payrollItem,data,split);
  const income=regionManagerIncomeValue(data,split,payrollItem);
  const leadTeamCount=Math.max(0,(data.managerTeams||[]).length-(split.directTeam?1:0));
  const monthlyProfit=regionManagerAdjustedMonthlyProfitShare(payrollItem,data,split);
  const quarterProfit=regionManagerQuarterProfitCumulative(payrollItem,selectedPayrollMonth());
  const yearProfit=regionManagerYearProfitCumulative(payrollItem,selectedPayrollMonth().slice(0,4),selectedPayrollMonth());
  return [
    {group:"Lương quản lý khu vực"},
    {label:"Tổng doanh thu công ty",value:money(data.companyRevenue),tone:"money",percent:percentValue(data.companyRevenue,data.companyRevenue)},
    {label:"Doanh Thu khu vực",value:money(data.paidGdtc),tone:"money",percent:percentValue(data.paidGdtc,data.companyRevenue)},
    {label:"Team QLKV",value:split.directTeam||"Chưa chọn",tone:"money",percent:""},
    {label:"Lương Sale",value:money(data.saleSalary),tone:"money",percent:pctRegion(data.saleSalary)},
    {label:"Lương Team QLKV",value:money(split.directTeamSalary),tone:"highlight",percent:pctRegion(split.directTeamSalary)},
    {label:"Lương Leader",value:money(split.leadTeamsSalary),tone:"highlight",percent:leadTeamCount?`${pctRegion(split.leadTeamsSalary)} · ${leadTeamCount} team`:pctRegion(split.leadTeamsSalary)},
    {label:`${percentInputValue(data.settings.qlkvRate)}% QLKV`,value:money(data.qlkvSalary),tone:"highlight",percent:pctRegion(data.qlkvSalary)},
    {label:`${percentInputValue(data.settings.ceoRate)}% CEO`,value:money(data.ceoShare),tone:"money",percent:pctRegion(data.ceoShare)},
    {label:"Chi phí khu vực",value:money(data.regionCost),tone:"tax",percent:pctRegion(data.regionCost)},
    {label:"Dự án mang về",value:money(data.projectBringCost),tone:"tax",percent:pctRegion(data.projectBringCost)},
    {label:"Chi Phí công ty",value:money(data.companyCost),tone:"tax",percent:pctRegion(data.companyCost)},
    {label:"Lợi nhuận chung",value:money(split.commonProfit),tone:"total",percent:pctRegion(split.commonProfit)},
    {label:"Lợi nhuận Khu vực",value:money(adjustedRegionProfit),tone:"money",percent:`${percentInputValue(data.settings.regionProfitRate)}%`},
    {label:"Lợi nhuận tháng",value:money(monthlyProfit),tone:"money",percent:pctRegion(monthlyProfit)},
    {label:"Lợi nhuận tích lũy quý",value:money(quarterProfit),tone:"money",percent:pctRegion(quarterProfit)},
    {label:"Lợi nhuận tích lũy năm",value:money(yearProfit),tone:"money",percent:pctRegion(yearProfit)},
    {label:"Lợi nhuận công ty",value:money(split.companyProfit),tone:"money",percent:`${percentInputValue(data.settings.companyProfitRate)}%`},
    {label:"Thu nhập",value:money(income),tone:"total",percent:pctRegion(income)}
  ];
}
function regionManagerProfitMonthValues(item,month){
  const data=regionManagerPayrollForRegion(item.region,month);
  const split=regionManagerTeamSalarySplit(item,month);
  const regionProfit=regionManagerAdjustedRegionProfit(item,data,split,month);
  const monthlyProfit=regionManagerAdjustedMonthlyProfitShare(item,data,split,month);
  const quarterProfit=regionManagerAdjustedQuarterProfitShare(item,data,split,month);
  const yearProfit=regionManagerAdjustedYearProfitShare(item,data,split,month);
  return {regionProfit,monthlyProfit,quarterProfit,yearProfit,companyProfit:split.companyProfit};
}
function monthsThroughQuarter(month){
  const year=String(month||selectedPayrollMonth()).slice(0,4);
  const monthNumber=Number(String(month||selectedPayrollMonth()).slice(5,7))||1;
  const quarterStart=Math.floor((monthNumber-1)/3)*3+1;
  return Array.from({length:monthNumber-quarterStart+1},(_,i)=>`${year}-${String(quarterStart+i).padStart(2,"0")}`);
}
function monthsThroughYear(month){
  const year=String(month||selectedPayrollMonth()).slice(0,4);
  const monthNumber=Number(String(month||selectedPayrollMonth()).slice(5,7))||1;
  return Array.from({length:monthNumber},(_,i)=>`${year}-${String(i+1).padStart(2,"0")}`);
}
function regionManagerQuarterProfitCumulative(item,throughMonth=selectedPayrollMonth()){
  return monthsThroughQuarter(throughMonth).reduce((sum,month)=>sum+regionManagerProfitMonthValues(item,month).quarterProfit,0);
}
function regionManagerYearProfitCumulative(item,year=selectedPayrollMonth().slice(0,4),throughMonth=selectedPayrollMonth()){
  return monthsThroughYear(throughMonth).filter(month=>month.slice(0,4)===String(year)).reduce((sum,month)=>sum+regionManagerProfitMonthValues(item,month).yearProfit,0);
}
function regionManagerProfitYearTable(item,year=selectedPayrollMonth().slice(0,4)){
  const months=monthsForYear(year);
  const values=months.map(month=>{
    const data=regionManagerProfitMonthValues(item,month);
    return {...data,quarterCumulative:regionManagerQuarterProfitCumulative(item,month),yearCumulative:regionManagerYearProfitCumulative(item,year,month)};
  });
  const moneyCell=value=>`<td class="money">${value?money(value):""}</td>`;
  const row=(label,field)=>`<tr><td><strong>${label}</strong></td><td class="money year-total">${money(values.reduce((sum,x)=>sum+toNumber(x[field]),0))}</td>${values.map(v=>moneyCell(v[field])).join("")}</tr>`;
  const customRow=(label,field,total)=>`<tr><td><strong>${label}</strong></td><td class="money year-total">${total?money(total):""}</td>${values.map(v=>moneyCell(v[field])).join("")}</tr>`;
  const quarterTotal=values.reduce((sum,x)=>sum+toNumber(x.quarterProfit),0);
  const yearTotal=values.reduce((sum,x)=>sum+toNumber(x.yearProfit),0);
  return `<div class="panel tracking-metric-panel qlkv-profit-year-panel"><div class="panel-head"><div><h3>Bảng tích lũy lợi nhuận năm</h3><div class="panel-sub">Theo 12 tháng năm ${year}, tính theo lợi nhuận khu vực sau phân bổ</div></div></div><div class="table-wrap"><table class="data-table tracking-year-table qlkv-profit-year-table"><thead><tr><th>Chỉ tiêu</th><th>Tổng năm</th>${months.map(m=>`<th>T${Number(m.slice(5))}</th>`).join("")}</tr></thead><tbody>${row("Lợi nhuận Khu vực","regionProfit")}${row("Lợi nhuận tháng","monthlyProfit")}${customRow("Lợi nhuận tích lũy quý","quarterCumulative",quarterTotal)}${customRow("Lợi nhuận tích lũy năm","yearCumulative",yearTotal)}</tbody></table></div></div>`;
}
function regionManagerPayrollPage(){
  const region=activeRegion();
  const accounts=regionManagerPayrollAccounts();
  const active=activeDisplayPerson();
  const item=accounts.find(row=>sameCatalogValue(row.region,region)&&(sameCatalogValue(row.user?.employeeCode,active.code)||sameCatalogValue(row.user?.name,active.name)))||
    accounts.find(row=>sameCatalogValue(row.region,region))||
    {user:{name:active.name,employeeCode:active.code,team:activeTeam()},person:activePerson(),region,data:regionManagerPayrollForRegion(region)};
  const display=regionManagerDisplay(item);
  const lead=item.person||{name:display.name,code:display.code,team:regionManagerDirectTeam(item),region:item.region,salaryCoef:.45,kpiHistory:{},deals:0,revenue:0,income:0,status:""};
  const data=item.data||regionManagerPayrollForRegion(region);
  return `<div class="section-title"><div><h2>Bảng lương quản lý khu vực ${periodShortLabel(selectedPayrollMonth())}</h2><p>${scopeLabel()} · Dữ liệu lấy theo cài đặt lương QLKV của giám đốc</p></div></div><div class="manager-payroll-grid region-manager-payroll-grid">${payrollRowsCard("PHIẾU LƯƠNG QUẢN LÝ KHU VỰC","Khu vực quản lý: "+region,lead,regionManagerPayrollRows(data,item),"","")}</div>${regionManagerProfitYearTable(item)}`;
}
function regionManagerPayrollAccounts(){
  const rows=[];
  Object.entries(regionOwnerMap||{}).forEach(([region,owner])=>{
    if(!String(owner||"").trim()||sameCatalogValue(owner,"CEO")||sameCatalogValue(region,"CÔNG TY"))return;
    const person=people.find(p=>sameCatalogValue(p.name,owner)||sameCatalogValue(p.code,owner));
    rows.push({user:{name:person?.name||owner,employeeCode:person?.code||"",username:owner,role:"regionManager"},person,region:findCatalogMatch(regionCatalog,region)||region,data:regionManagerPayrollForRegion(region)});
  });
  authUsers.filter(u=>u.role==="regionManager"&&u.status!=="locked").forEach(u=>{
    const person=people.find(p=>sameCatalogValue(p.code,u.employeeCode));
    const region=findCatalogMatch(regionCatalog,u.region||person?.region)||u.region||person?.region||"Chưa gắn khu vực";
    const owner=regionOwnerMap[region]||Object.entries(regionOwnerMap||{}).find(([r])=>sameCatalogValue(r,region))?.[1]||"";
    if(sameCatalogValue(u.name,"Quản lý Khu Vực"))return;
    if(!person&&String(owner||"").trim())return;
    rows.push({user:u,person,region,data:regionManagerPayrollForRegion(region)});
  });
  const seen=new Set();
  return rows.filter(item=>{
    const key=`${normalizeCatalogKey(item.region)}|${normalizeCatalogKey(item.user.name)}|${normalizeCatalogKey(item.user.employeeCode)}`;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  }).sort((a,b)=>a.region.localeCompare(b.region,"vi")||a.user.name.localeCompare(b.user.name,"vi"));
}
function regionManagerDirectTeam(item){
  managerSalarySettings.regionManagerTeams=managerSalarySettings.regionManagerTeams||{};
  const selected=managerSalarySettings.regionManagerTeams[regionManagerTeamKey(item)];
  const team=selected||item.user?.team||item.person?.team||"";
  return findCatalogMatch(teamCatalog,team)||team;
}
function regionManagerTeamSalarySplit(item,month=selectedPayrollMonth()){
  const d=regionManagerPayrollForRegion(item.region,month);
  const directTeam=regionManagerDirectTeam(item);
  const inRegion=directTeam&&sameCatalogValue(teamRegionMap[directTeam]||item.person?.region||item.region,item.region);
  const directTeamRevenue=inRegion?teamPaidRevenueForMonth(directTeam,month):0;
  const directTeamSalary=Math.round(directTeamRevenue*.08);
  const oldDirectTeamPay=directTeam?teamManagerPayrollForTeamAtMonth(directTeam,month):null;
  const oldDirectSalary=oldDirectTeamPay&&inRegion?toNumber(oldDirectTeamPay.totalSalary):0;
  const leadTeamsSalary=Math.max(0,toNumber(d.managerSalary)-oldDirectSalary);
  const adjustedManagerSalary=directTeamSalary+leadTeamsSalary;
  const commonProfit=Math.max(0,toNumber(d.paidGdtc)-toNumber(d.saleSalary)-adjustedManagerSalary-toNumber(d.qlkvSalary)-toNumber(d.ceoShare)-toNumber(d.regionCost)-toNumber(d.projectBringCost)-toNumber(d.companyCost));
  const regionProfit=Math.round(commonProfit*toNumber(d.settings?.regionProfitRate));
  const companyProfit=Math.round(commonProfit*toNumber(d.settings?.companyProfitRate));
  return {directTeam,directTeamRevenue,directTeamSalary,leadTeamsSalary,adjustedManagerSalary,commonProfit,regionProfit,companyProfit};
}
function regionManagerMonthlyProfitShare(split){
  return Math.round(toNumber(split?.regionProfit)*.5);
}
function regionProfitTransfersForMonth(month=selectedPayrollMonth()){
  managerSalarySettings.regionProfitTransfers=Array.isArray(managerSalarySettings.regionProfitTransfers)?managerSalarySettings.regionProfitTransfers:[];
  return managerSalarySettings.regionProfitTransfers;
}
function regionProfitTransferRegionItem(region,month=selectedPayrollMonth(),cache={}){
  const canonicalRegion=findCatalogMatch(regionCatalog,region)||region;
  const key=normalizeCatalogKey(`transfer|${canonicalRegion}|${month}`);
  if(cache[key])return cache[key];
  const account=regionManagerPayrollAccounts().find(item=>sameCatalogValue(item.region,canonicalRegion));
  const data=regionManagerPayrollForRegion(account?.region||canonicalRegion,month);
  cache[key]=account?{...account,data}:{user:{name:"",employeeCode:""},person:null,region:canonicalRegion,data};
  return cache[key];
}
function regionProfitTransferAmount(transfer,month=selectedPayrollMonth(),cache={}){
  if(sameCatalogValue(transfer.fromRegion,transfer.toRegion))return 0;
  const rate=toNumber(transfer.rate)/100;
  if(!rate||!transfer.fromRegion)return 0;
  const sourceItem=regionProfitTransferRegionItem(transfer.fromRegion,month,cache);
  const sourceSplit=regionManagerTeamSalarySplit(sourceItem,month);
  return Math.round(toNumber(sourceSplit.commonProfit)*rate);
}
function regionProfitTransferNet(region,month=selectedPayrollMonth()){
  const cache={};
  return regionProfitTransfersForMonth(month).reduce((sum,t)=>{
    const amount=regionProfitTransferAmount(t,month,cache);
    if(sameCatalogValue(t.toRegion,region))sum+=amount;
    return sum;
  },0);
}
function regionManagerAdjustedRegionProfit(item,data,split,month=selectedPayrollMonth()){
  return toNumber(split?.regionProfit)+regionProfitTransferNet(item.region||data?.region,month);
}
function regionManagerAdjustedMonthlyProfitShare(item,data,split,month=selectedPayrollMonth()){
  return Math.round(regionManagerAdjustedRegionProfit(item,data,split,month)*.5);
}
function regionManagerAdjustedQuarterProfitShare(item,data,split,month=selectedPayrollMonth()){
  return Math.round(regionManagerAdjustedRegionProfit(item,data,split,month)*.3);
}
function regionManagerAdjustedYearProfitShare(item,data,split,month=selectedPayrollMonth()){
  return Math.round(regionManagerAdjustedRegionProfit(item,data,split,month)*.2);
}
function regionManagerIncomeValue(data,split,item=null,month=selectedPayrollMonth()){
  return toNumber(split?.directTeamSalary)+toNumber(data?.qlkvSalary)+regionManagerAdjustedMonthlyProfitShare(item||{region:data?.region},data,split,month);
}
function filteredRegionManagerPayrollAccounts(rows=regionManagerPayrollAccounts()){
  const query=String(state.regionManagerPayrollQuery||"").trim().toLowerCase();
  return rows.filter(item=>{
    const user=item.user||{};
    const person=item.person||{};
    const text=[user.name,user.username,user.employeeCode,person.name,person.code,item.region].join(" ").toLowerCase();
    return (!query||text.includes(query))&&
      (!state.regionManagerPayrollManager||sameCatalogValue(regionManagerPayrollKey(item),state.regionManagerPayrollManager))&&
      (!state.regionManagerPayrollRegion||sameCatalogValue(item.region,state.regionManagerPayrollRegion));
  });
}
function regionManagerPayrollKey(item){
  return `${item.user?.name||""}|${item.user?.employeeCode||item.person?.code||item.user?.username||""}|${item.region||""}`;
}
function regionManagerDisplay(item){
  const code=item.user?.employeeCode||item.person?.code||item.user?.username||"";
  const person=item.person||personByCodeOrName(item.user?.name)||personByCodeOrName(code);
  const name=person?.name||item.user?.name||"Chưa gắn";
  const displayCode=person?.code||code;
  return {name,code:displayCode};
}
function regionManagerTeamKey(item){
  return normalizeCatalogKey(regionManagerPayrollKey(item));
}
function regionCompanyProfitTrackingTable(rows){
  const allMonths=[...new Set(transactions.map(displayPeriodMonth).concat(transactions.map(x=>x.gdtcMonth)).concat(selectedPayrollMonth()))].filter(Boolean).sort();
  const years=[...new Set(allMonths.map(m=>m.slice(0,4)))].sort();
  const selectedYear=state.regionManagerProfitYear||selectedPayrollMonth().slice(0,4);
  const months=Array.from({length:12},(_,i)=>`${selectedYear}-${String(i+1).padStart(2,"0")}`);
  const moneyCell=value=>`<td class="money">${value?money(value):""}</td>`;
  const row=(label,values,totalMode="sum",totalOverride=null)=>{
    const total=totalOverride!==null?totalOverride:totalMode==="last"?values[values.length-1]||0:values.reduce((sum,value)=>sum+value,0);
    return `<tr><td><strong>${label}</strong></td><td class="money year-total">${total?money(total):""}</td>${values.map(moneyCell).join("")}</tr>`;
  };
  const companyProfitValues=months.map(month=>rows.reduce((sum,item)=>sum+toNumber(regionManagerProfitMonthValues(item,month).companyProfit),0));
  const pg=paginateRows("regionManagerPayrolls.profit",rows);
  const companyProfitRow=pg.items.length?row("Lợi nhuận công ty",companyProfitValues):"";
  const metricRows=pg.items.flatMap(item=>{
    const monthValues=months.map(month=>regionManagerProfitMonthValues(item,month));
    const regionProfitValues=monthValues.map(x=>x.regionProfit);
    const monthlyProfitValues=monthValues.map(x=>x.monthlyProfit);
    const quarterCumulativeValues=months.map(month=>regionManagerQuarterProfitCumulative(item,month));
    const yearCumulativeValues=months.map(month=>regionManagerYearProfitCumulative(item,selectedYear,month));
    const quarterTotal=monthValues.reduce((sum,x)=>sum+toNumber(x.quarterProfit),0);
    const yearTotal=monthValues.reduce((sum,x)=>sum+toNumber(x.yearProfit),0);
    const manager=regionManagerDisplay(item);
    const groupRow=`<tr class="payroll-group-row"><td colspan="14">${manager.name} - ${item.region}<span class="muted"> ${manager.code||""}</span></td></tr>`;
    return [
      groupRow,
      row("Lợi nhuận Khu Vực",regionProfitValues),
      row("Lợi nhuận Tháng",monthlyProfitValues),
      row("Lợi nhuận tích lũy quý",quarterCumulativeValues,"sum",quarterTotal),
      row("Lợi nhuận tích lũy năm",yearCumulativeValues,"sum",yearTotal)
    ];
  }).join("");
  const yearOptions=(years.length?years:[selectedYear]).map(y=>`<option value="${y}" ${selectedYear===y?"selected":""}>${y}</option>`).join("");
  return `<div class="panel tracking-metric-panel region-profit-tracking-panel"><div class="panel-head"><div><h3>Theo dõi Lợi Nhuận Khu Vực - Công Ty</h3><div class="panel-sub">Theo 12 tháng, tính theo bảng lương QLKV đang lọc</div></div><label class="filter-field"><span>Năm</span><select id="regionManagerProfitYear">${yearOptions}</select></label></div><div class="table-wrap"><table class="data-table tracking-year-table"><thead><tr><th>Phân Bổ</th><th>Tổng Lợi Nhuận</th>${months.map(m=>`<th>T${Number(m.slice(5))}</th>`).join("")}</tr></thead><tbody>${companyProfitRow}${metricRows||`<tr><td colspan="14" class="muted">Không có dữ liệu lợi nhuận theo bộ lọc hiện tại</td></tr>`}</tbody></table></div>${paginationBar("regionManagerPayrolls.profit",pg)}</div>`;
}
function regionProfitTransferPanel(){
  managerSalarySettings.regionProfitTransfers=Array.isArray(managerSalarySettings.regionProfitTransfers)?managerSalarySettings.regionProfitTransfers:[];
  const regions=regionCatalog.filter(r=>!sameCatalogValue(r,"CÔNG TY"));
  const option=(selected="")=>regions.map(r=>`<option value="${r}" ${sameCatalogValue(selected,r)?"selected":""}>${r}</option>`).join("");
  const pg=paginateRows("settings.profitTransfer",managerSalarySettings.regionProfitTransfers);
  const rows=pg.items.map((t,index)=>{
    const id=t.id||String(pg.start+index);
    const amount=regionProfitTransferAmount(t);
    return `<tr><td><select class="cell-input region-profit-transfer-field" data-id="${id}" data-field="fromRegion">${option(t.fromRegion)}</select></td><td><select class="cell-input region-profit-transfer-field" data-id="${id}" data-field="toRegion">${option(t.toRegion)}</select></td><td><input class="cell-input num region-profit-transfer-field" data-id="${id}" data-field="rate" type="number" step="0.1" value="${t.rate||""}"></td><td class="money">${money(amount)}</td><td><button class="btn ghost danger-text region-profit-transfer-delete" data-id="${id}">Xóa</button></td></tr>`;
  }).join("");
  return `<div class="panel region-profit-transfer-panel"><div class="panel-head"><div><h3>Phân bổ lợi nhuận liên khu vực</h3><div class="panel-sub">Tỷ lệ % tính trên lợi nhuận chung khu vực nguồn và cộng vào LN KV khu vực nhận</div></div><button class="btn ghost" id="addRegionProfitTransfer">+ Thêm phân bổ</button></div><div class="table-wrap"><table class="data-table settings-table region-profit-transfer-table"><thead><tr><th>Khu vực nguồn</th><th>Khu vực nhận</th><th>Tỷ lệ %</th><th>Giá trị tính</th><th></th></tr></thead><tbody>${rows||`<tr><td colspan="5" class="muted">Chưa có phân bổ lợi nhuận liên khu vực</td></tr>`}</tbody></table></div>${paginationBar("settings.profitTransfer",pg)}</div>`;
}
function directorRegionManagerPayrollPage(){
  const allRows=regionManagerPayrollAccounts();
  const rows=filteredRegionManagerPayrollAccounts(allRows);
  const pg=paginateRows("regionManagerPayrolls",rows);
  const companyRevenue=companyPaidGdtcRevenue();
  const companyCost=totalCompanyCostSetting();
  const regionOptions=[...new Set(allRows.map(item=>item.region).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const managerOptions=allRows.map(item=>{const manager=regionManagerDisplay(item);return {value:regionManagerPayrollKey(item),label:`${manager.name}${manager.code?` - ${manager.code}`:""} · ${item.region}`}});
  const filters=`<div class="toolbar tracking-toolbar"><input class="search" id="regionManagerPayrollQuery" placeholder="Tìm QLKV, mã NV..." value="${state.regionManagerPayrollQuery}"><div class="filter-row"><label class="filter-field"><span>QLKV</span><select id="regionManagerPayrollManager"><option value="">Tất cả</option>${managerOptions.map(o=>`<option value="${o.value}" ${state.regionManagerPayrollManager===o.value?"selected":""}>${o.label}</option>`).join("")}</select></label><label class="filter-field"><span>Khu vực</span><select id="regionManagerPayrollRegion"><option value="">Tất cả</option>${regionOptions.map(r=>`<option value="${r}" ${state.regionManagerPayrollRegion===r?"selected":""}>${r}</option>`).join("")}</select></label><button class="btn ghost" id="clearRegionManagerPayrollFilters">Xóa lọc</button></div></div>`;
  const summary=`<div class="transaction-summary region-manager-summary"><div><span>Tổng doanh thu công ty</span><strong>${money(companyRevenue)}</strong></div><div><span>Chi phí tổng công ty</span><input class="cell-input num company-manager-setting money-setting" data-field="companyCost" value="${plainNumber(companyCost)}"></div></div>`;
  const totals=rows.reduce((sum,item)=>{
    const d=item.data,split=regionManagerTeamSalarySplit(item);
    sum.paidGdtc+=d.paidGdtc;
    sum.saleSalary+=d.saleSalary;
    sum.directTeamSalary+=split.directTeamSalary;
    sum.leadTeamsSalary+=split.leadTeamsSalary;
    sum.managerSalary+=split.adjustedManagerSalary;
    sum.qlkvSalary+=d.qlkvSalary;
    sum.ceoShare+=d.ceoShare;
    sum.regionCost+=d.regionCost;
    sum.projectBringCost+=d.projectBringCost;
    sum.companyCost+=d.companyCost;
    sum.commonProfit+=split.commonProfit;
    sum.regionProfit+=regionManagerAdjustedRegionProfit(item,d,split);
    sum.companyProfit+=split.companyProfit;
    sum.income+=regionManagerIncomeValue(d,split,item);
    return sum;
  },{paidGdtc:0,saleSalary:0,managerSalary:0,directTeamSalary:0,leadTeamsSalary:0,qlkvSalary:0,ceoShare:0,regionCost:0,projectBringCost:0,companyCost:0,commonProfit:0,regionProfit:0,companyProfit:0,income:0});
  const totalMoneyCell=value=>`<td class="money">${money(value)}<div class="muted">${percentValue(value,totals.paidGdtc)}</div></td>`;
  const totalRow=rows.length?`<tfoot><tr class="region-total-row"><td><strong>Tổng số</strong></td><td>${rows.length} QLKV</td><td></td><td class="money">${money(totals.paidGdtc)}<div class="muted">${percentValue(totals.paidGdtc,companyRevenue)} tổng CTY</div></td>${totalMoneyCell(totals.saleSalary)}${totalMoneyCell(totals.directTeamSalary)}${totalMoneyCell(totals.leadTeamsSalary)}${totalMoneyCell(totals.qlkvSalary)}${totalMoneyCell(totals.ceoShare)}${totalMoneyCell(totals.regionCost)}${totalMoneyCell(totals.projectBringCost)}${totalMoneyCell(totals.companyCost)}${totalMoneyCell(totals.commonProfit)}${totalMoneyCell(totals.regionProfit)}${totalMoneyCell(totals.companyProfit)}${totalMoneyCell(totals.income)}<td></td><td></td></tr></tfoot>`:"";
  const tableRows=pg.items.map(item=>{
    const d=item.data,s=d.settings;
    const split=regionManagerTeamSalarySplit(item);
    const manager=regionManagerDisplay(item);
    const teamOptions=teamsForRegion(item.region);
    const teamSelect=`<select class="cell-input qlkv-team-setting" data-key="${regionManagerTeamKey(item)}"><option value="">Chọn team</option>${teamOptions.map(team=>`<option value="${team}" ${sameCatalogValue(split.directTeam,team)?"selected":""}>${team}</option>`).join("")}</select>`;
    return `<tr><td><strong>${manager.name}</strong><div class="muted">${manager.code||""}</div></td><td>${item.region}</td><td>${teamSelect}</td><td class="money">${money(d.paidGdtc)}<div class="muted">${percentValue(d.paidGdtc,d.companyRevenue)} tổng CTY</div></td><td class="money">${money(d.saleSalary)}</td><td class="money">${money(split.directTeamSalary)}</td><td class="money">${money(split.leadTeamsSalary)}<div class="muted">${Math.max(0,d.managerTeams.length-(split.directTeam?1:0))} team</div></td><td><input class="cell-input num region-manager-setting money-setting" data-region="${item.region}" data-field="qlkvSalaryOverride" value="${plainNumber(d.qlkvSalary)}"></td><td><input class="cell-input num region-manager-setting money-setting" data-region="${item.region}" data-field="ceoShareOverride" value="${plainNumber(d.ceoShare)}"></td><td><input class="cell-input num region-manager-setting money-setting" data-region="${item.region}" data-field="regionCost" value="${plainNumber(s.regionCost)}"></td><td><input class="cell-input num region-manager-setting money-setting" data-region="${item.region}" data-field="projectBringCost" value="${plainNumber(s.projectBringCost)}"></td><td class="money">${money(d.companyCost)}</td><td class="money">${money(split.commonProfit)}<div class="muted">${percentValue(split.commonProfit,d.paidGdtc)}</div></td><td class="money">${money(regionManagerAdjustedRegionProfit(item,d,split))}</td><td class="money">${money(split.companyProfit)}</td><td class="money">${money(regionManagerIncomeValue(d,split,item))}</td><td><input class="cell-input num region-manager-setting" data-region="${item.region}" data-field="regionProfitRate" value="${percentInputValue(s.regionProfitRate)}"></td><td><input class="cell-input num region-manager-setting" data-region="${item.region}" data-field="companyProfitRate" value="${percentInputValue(s.companyProfitRate)}"></td></tr>`;
  }).join("");
  return `<div class="section-title"><div><h2>Bảng Lương QLKV ${periodShortLabel(selectedPayrollMonth())}</h2><p>Giám đốc nhập chi phí, tỷ lệ lợi nhuận và kiểm tra lương toàn bộ quản lý khu vực</p></div><button class="btn ghost" id="exportRegionManagerPayrollExcel">Xuất Excel QLKV</button></div>${summary}${filters}${regionProfitTransferPanel()}<div class="table-wrap"><table class="data-table payroll-table region-director-table"><thead><tr><th>QLKV</th><th>Khu vực</th><th>Team QLKV</th><th>DT khu vực</th><th>Lương Sale</th><th>Lương Team QLKV</th><th>Lương Leader</th><th>Lương QLKV</th><th>Lương CEO</th><th>Chi phí KV</th><th>Dự án mang về</th><th>Chi phí CTY</th><th>Lợi nhuận chung</th><th>LN KV</th><th>LN CTY</th><th>Thu nhập</th><th>% LN KV</th><th>% LN CTY</th></tr></thead><tbody>${tableRows||`<tr><td colspan="18" class="muted">Không có QLKV theo bộ lọc hiện tại</td></tr>`}</tbody>${totalRow}</table></div>${paginationBar("regionManagerPayrolls",pg)}${regionCompanyProfitTrackingTable(rows)}`;
}
function managerPayrollPage(){
  if(state.role==="regionManager")return regionManagerPayrollPage();
  if(state.role==="director")return directorTeamManagerPayrollPage();
  const lead=activePerson();
  const salePay=managerSalePayroll(lead);
  const saleMetrics=employeeMonthMetrics(lead,selectedPayrollMonth());
  const managerPay=managerTeamPayroll();
  const saleRows=[
    {group:"Lương Sale phòng"},
    {label:"Doanh thu GDTC đã thu",value:money(saleMetrics.paidGdtcRevenue),tone:"money"},
    {label:"VAT",value:money(saleMetrics.paidVat),tone:"tax"},
    {label:"Doanh thu sau VAT",value:money(saleMetrics.paidNetRevenue),tone:"money"},
    {label:"Doanh thu KPI",value:money(salePay.kpiRevenue),tone:"highlight"},
    {label:"Thưởng",value:salePay.kpiBonus?money(salePay.kpiBonus):money(0),tone:"bonus"},
    {label:"Lương trước thuế",value:money(salePay.incomeBeforeTax),tone:"money"},
    {label:"Thuế TNCN",value:salePay.tax?money(salePay.tax):money(0),tone:"tax"},
    {label:"Thu nhập sau thuế",value:money(salePay.netIncome),tone:"total"}
  ];
  const managerRows=[
    {group:"Lương quản lý team"},
    {label:"Doanh thu GDTC đã thu",value:money(managerPay.paidGdtc),tone:"money"},
    {label:"Lương cơ bản",value:money(managerPay.baseSalary),tone:"money"},
    {label:"Lương KPI",value:money(managerPay.kpiSalary),tone:"highlight"},
    {label:"Tổng Lương",value:money(managerPay.totalSalary),tone:"total"},
    {label:"Thuế TNCN",value:managerPay.tax?money(managerPay.tax):money(0),tone:"tax"},
    {label:"Thu nhập sau thuế",value:money(managerPay.netIncome),tone:"total"}
  ];
  return `<div class="section-title"><div><h2>Bảng lương quản lý ${periodShortLabel(selectedPayrollMonth())}</h2><p>${scopeLabel()} · Lead có 2 bảng lương độc lập</p></div></div><div class="manager-payroll-grid">${payrollRowsCard("PHIẾU LƯƠNG SALE PHÒNG","Team: "+lead.team+" - Khu Vực: "+lead.region,lead,saleRows,"","")}${payrollRowsCard("PHIẾU LƯƠNG QUẢN LÝ TEAM","Team quản lý: "+activeTeam(),lead,managerRows,"","")}</div>`;
}

function payrollForPersonAtMonth(p,month){
  if(month===selectedPayrollMonth())return payrollForPerson(p);
  const kpiRevenue=kpiForPersonMonth(p,month);
  const kpiBonus=kpiRevenue>=toNumber(kpiSettings.bonusThreshold)?toNumber(kpiSettings.bonusAmount):0;
  const salaryCoef=toNumber(p.salaryCoef||1);
  const incomeBeforeTax=Math.max(0,Math.round(kpiRevenue*salaryCoef+kpiBonus));
  const tax=incomeBeforeTax>=5000000?Math.round(incomeBeforeTax*.1):0;
  return {depositRevenue:0,gdtcAfterVat:kpiRevenue,paidGdtcAfterVat:kpiRevenue,revenueDeduction:0,kpiRevenue,kpiBonus,salaryCoef,incomeBeforeTax,tax,netIncome:incomeBeforeTax-tax,deals:0};
}
function trackingMonthFinance(p,month){
  const personTx=transactions.filter(x=>x.employeeCode===p.code&&displayPeriodMonth(x)===month);
  const metrics=transactionMetrics(personTx,month);
  const kpiRevenue=kpiForPersonMonth(p,month);
  const paidGdtcAfterVat=metrics.paidNetRevenue;
  const kpiBonus=kpiRevenue>=toNumber(kpiSettings.bonusThreshold)?toNumber(kpiSettings.bonusAmount):0;
  const incomeBeforeTax=Math.max(0,Math.round(paidGdtcAfterVat*toNumber(p.salaryCoef||1)+kpiBonus));
  const tax=incomeBeforeTax>=5000000?Math.round(incomeBeforeTax*.1):0;
  const netIncome=incomeBeforeTax-tax;
  return {kpiRevenue,paidGdtcAfterVat,incomeBeforeTax,tax,netIncome};
}
function trackingPage(){
  const allMonths=[...new Set(people.flatMap(p=>Object.keys(p.kpiHistory||{})).concat(transactions.map(displayPeriodMonth)).concat(transactions.map(x=>x.gdtcMonth)).concat(selectedPayrollMonth()))].filter(Boolean).sort();
  const years=[...new Set(allMonths.map(m=>m.slice(0,4)))].sort();
  const selectedYear=state.trackingYear||selectedPayrollMonth().slice(0,4);
  const months=Array.from({length:12},(_,i)=>`${selectedYear}-${String(i+1).padStart(2,"0")}`);
  const query=state.trackingQuery.trim().toLowerCase();
  const trackingPeople=scopedPeople();
  const showTeamFilter=state.role==="director"||state.role==="regionManager";
  const showRegionFilter=state.role==="director";
  const trackingTeamOptions=[...new Set(trackingPeople
    .filter(p=>!showRegionFilter||!state.trackingRegion||p.region===state.trackingRegion)
    .map(p=>p.team).filter(Boolean))];
  const trackingRegionOptions=[...new Set(trackingPeople.map(p=>p.region).filter(Boolean))];
  const trackingTeamFilter=showTeamFilter?`<label class="filter-field"><span>Team</span><select id="trackingTeam"><option value="">Tất cả</option>${trackingTeamOptions.map(t=>`<option value="${t}" ${state.trackingTeam===t?"selected":""}>${t}</option>`).join("")}</select></label>`:"";
  const trackingRegionFilter=showRegionFilter?`<label class="filter-field"><span>Khu vực</span><select id="trackingRegion"><option value="">Tất cả</option>${trackingRegionOptions.map(r=>`<option value="${r}" ${state.trackingRegion===r?"selected":""}>${r}</option>`).join("")}</select></label>`:"";
  const rows=scopedPeople().filter(p=>
    (!query||`${p.code} ${p.name}`.toLowerCase().includes(query))&&
    (!showTeamFilter||!state.trackingTeam||p.team===state.trackingTeam)&&
    (!showRegionFilter||!state.trackingRegion||p.region===state.trackingRegion)
  ).map(p=>({person:p,months:Object.fromEntries(months.map(m=>[m,trackingMonthFinance(p,m)]))}));
  const totalBy=field=>rows.reduce((sum,row)=>sum+months.reduce((monthSum,m)=>monthSum+row.months[m][field],0),0);
  const summary=`<div class="transaction-summary tracking-summary tracking-summary-5"><div><span>Doanh thu KPI</span><strong>${money(totalBy("kpiRevenue"))}</strong></div><div><span>GDTC đã thu</span><strong>${money(totalBy("paidGdtcAfterVat"))}</strong></div><div><span>Lương trước thuế</span><strong>${money(totalBy("incomeBeforeTax"))}</strong></div><div><span>Thuế TNCN</span><strong>${money(totalBy("tax"))}</strong></div><div><span>Thu nhập sau thuế</span><strong>${money(totalBy("netIncome"))}</strong></div></div>`;
  const renderMetricTable=(title,field)=>{
    const pg=paginateRows(`tracking.${field}`,rows);
    return `<div class="panel tracking-metric-panel"><div class="panel-head"><div><h3>${title}</h3><div class="panel-sub">Theo 12 tháng năm ${selectedYear}</div></div></div><div class="table-wrap"><table class="data-table tracking-year-table"><thead><tr><th>Mã NV</th><th>Tên</th><th>Team</th><th>Khu vực</th><th>Tổng năm</th>${months.map(m=>`<th>T${Number(m.slice(5))}</th>`).join("")}</tr></thead><tbody>${pg.items.map(({person:p,months:data})=>{const yearTotal=months.reduce((sum,m)=>sum+data[m][field],0);return `<tr><td><strong>${p.code}</strong></td><td><strong>${p.name}</strong></td><td>${p.team}</td><td>${p.region}</td><td class="money year-total">${yearTotal?money(yearTotal):""}</td>${months.map(m=>`<td class="money">${data[m][field]?money(data[m][field]):""}</td>`).join("")}</tr>`}).join("")}</tbody></table></div>${paginationBar(`tracking.${field}`,pg)}</div>`;
  };
  return `<div class="section-title"><div><h2>Theo dõi Doanh Thu Sale - Lương</h2><p>Theo 12 tháng của năm, lọc theo mã nhân viên, tên, team hoặc khu vực</p></div></div><div class="toolbar tracking-toolbar"><input class="search" id="trackingQuery" placeholder="Tìm mã nhân viên, tên..." value="${state.trackingQuery}"><div class="filter-row"><label class="filter-field"><span>Năm</span><select id="trackingYear">${years.map(y=>`<option value="${y}" ${selectedYear===y?"selected":""}>${y}</option>`).join("")}</select></label>${trackingTeamFilter}${trackingRegionFilter}</div></div>${summary}<div class="tracking-metric-grid">${renderMetricTable("Doanh thu KPI","kpiRevenue")}${renderMetricTable("Doanh thu GDTC đã thu","paidGdtcAfterVat")}${renderMetricTable("Lương trước thuế","incomeBeforeTax")}${renderMetricTable("Thuế TNCN","tax")}${renderMetricTable("Thu nhập sau thuế","netIncome")}</div>`;
}
function teamTrackingMonthFinance(group,month){
  const source=scopedAllTransactions();
  const monthTx=source.filter(x=>displayPeriodMonth(x)===month&&x.team===group.team&&x.region===group.region);
  const kpiTx=source.filter(x=>x.gdtcMonth===month&&x.team===group.team&&x.region===group.region);
  const metrics=transactionMetrics(monthTx,month);
  return {
    dealCount:metrics.dealCount,
    depositRevenue:metrics.depositRevenue,
    gdtcRevenue:metrics.netRevenue,
    kpiRevenue:gdtcMonthKpiRevenue(kpiTx,month),
    paidGdtcAfterVat:metrics.paidNetRevenue
  };
}
function teamTrackingPage(){
  const hideTeamFilter=state.role==="teamManager";
  const hideRegionFilter=state.role==="teamManager"||state.role==="regionManager";
  const allMonths=[...new Set(transactions.map(displayPeriodMonth).concat(transactions.map(x=>x.gdtcMonth)).concat(selectedPayrollMonth()))].filter(Boolean).sort();
  const years=[...new Set(allMonths.map(m=>m.slice(0,4)))].sort();
  const selectedYear=state.teamTrackingYear||selectedPayrollMonth().slice(0,4);
  const months=Array.from({length:12},(_,i)=>`${selectedYear}-${String(i+1).padStart(2,"0")}`);
  const sourcePeople=scopedPeople(), sourceTx=scopedAllTransactions();
  const groupMap={};
  sourcePeople.forEach(p=>{const key=`${p.region||"Chưa phân loại"}|${p.team||"Chưa phân loại"}`;groupMap[key]??={region:p.region||"Chưa phân loại",team:p.team||"Chưa phân loại",peopleCount:0};groupMap[key].peopleCount+=1});
  sourceTx.forEach(x=>{const key=`${x.region||"Chưa phân loại"}|${x.team||"Chưa phân loại"}`;groupMap[key]??={region:x.region||"Chưa phân loại",team:x.team||"Chưa phân loại",peopleCount:0}});
  const query=state.teamTrackingQuery.trim().toLowerCase();
  const rows=Object.values(groupMap).filter(g=>
    (!query||`${g.team} ${g.region}`.toLowerCase().includes(query))&&
    (hideTeamFilter||!state.teamTrackingTeam||g.team===state.teamTrackingTeam)&&
    (hideRegionFilter||!state.teamTrackingRegion||g.region===state.teamTrackingRegion)
  ).sort((a,b)=>a.region.localeCompare(b.region,"vi")||a.team.localeCompare(b.team,"vi"))
    .map(g=>({group:g,months:Object.fromEntries(months.map(m=>[m,teamTrackingMonthFinance(g,m)]))}));
  const totalBy=field=>rows.reduce((sum,row)=>sum+months.reduce((monthSum,m)=>monthSum+row.months[m][field],0),0);
  const opts=(items,value,all="Tất cả")=>`<option value="">${all}</option>${items.map(x=>`<option value="${x}" ${value===x?"selected":""}>${x}</option>`).join("")}`;
  const scopedTeams=[...new Set(Object.values(groupMap).map(g=>g.team).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const summary=`<div class="transaction-summary tracking-summary"><div><span>Tổng giao dịch</span><strong>${formatDealCount(totalBy("dealCount"))}</strong></div><div><span>Doanh thu cọc</span><strong>${money(totalBy("depositRevenue"))}</strong></div><div><span>Doanh thu GDTC</span><strong>${money(totalBy("gdtcRevenue"))}</strong></div><div><span>Doanh thu KPI</span><strong>${money(totalBy("kpiRevenue"))}</strong></div><div><span>GDTC đã thu</span><strong>${money(totalBy("paidGdtcAfterVat"))}</strong></div></div>`;
  const renderMetricTable=(title,field,isCount=false)=>{
    const pg=paginateRows(`teamTracking.${field}`,rows);
    return `<div class="panel tracking-metric-panel"><div class="panel-head"><div><h3>${title}</h3><div class="panel-sub">Theo 12 tháng năm ${selectedYear}</div></div></div><div class="table-wrap"><table class="data-table tracking-year-table team-tracking-year-table"><thead><tr><th>Khu vực</th><th>Team</th><th>Nhân sự</th><th>Tổng năm</th>${months.map(m=>`<th>T${Number(m.slice(5))}</th>`).join("")}</tr></thead><tbody>${pg.items.map(({group:g,months:data})=>{const yearTotal=months.reduce((sum,m)=>sum+data[m][field],0);const fmt=v=>isCount?(v?formatDealCount(v):""):(v?money(v):"");return `<tr><td><strong>${g.region}</strong></td><td><strong>${g.team}</strong></td><td>${g.peopleCount} sale</td><td class="money year-total">${fmt(yearTotal)}</td>${months.map(m=>`<td class="${isCount?"":"money"}">${fmt(data[m][field])}</td>`).join("")}</tr>`}).join("")}</tbody></table></div>${paginationBar(`teamTracking.${field}`,pg)}</div>`;
  };
  const orgFilters=`${hideTeamFilter?"":`<label class="filter-field"><span>Team</span><select id="teamTrackingTeam">${opts(scopedTeams,state.teamTrackingTeam)}</select></label>`}${hideRegionFilter?"":`<label class="filter-field"><span>Khu vực</span><select id="teamTrackingRegion">${opts(regionCatalog,state.teamTrackingRegion)}</select></label>`}`;
  return `<div class="section-title"><div><h2>Theo dõi Doanh Thu Team - Khu Vực</h2><p>Theo 12 tháng của năm</p></div></div><div class="toolbar tracking-toolbar"><input class="search" id="teamTrackingQuery" placeholder="Tìm team, khu vực..." value="${state.teamTrackingQuery}"><div class="filter-row"><label class="filter-field"><span>Năm</span><select id="teamTrackingYear">${years.map(y=>`<option value="${y}" ${selectedYear===y?"selected":""}>${y}</option>`).join("")}</select></label>${orgFilters}</div></div>${summary}<div class="tracking-metric-grid">${renderMetricTable("Tổng giao dịch","dealCount",true)}${renderMetricTable("Doanh thu cọc","depositRevenue")}${renderMetricTable("Doanh thu GDTC","gdtcRevenue")}${renderMetricTable("Doanh thu KPI","kpiRevenue")}${renderMetricTable("Doanh thu GDTC đã thu","paidGdtcAfterVat")}</div>`;
}
function reconcilePage(){
  return `<div class="section-title"><div><h2>Đối soát & cảnh báo</h2><p>Kiểm tra dữ liệu trước khi khóa kỳ lương</p></div><button class="btn primary" id="runCheck">Chạy kiểm tra lại</button></div><div class="checklist"><div class="check-card"><div class="count" style="color:var(--red)">14</div><h3>Tài khoản lỗi</h3><p>Mã nhân sự không tìm thấy trong danh mục ngân hàng.</p><span class="mini-link">Xem danh sách →</span></div><div class="check-card"><div class="count">6</div><h3>Thiếu ngày GDTC</h3><p>Giao dịch chưa có ngày hoàn thành thực tế.</p><span class="mini-link">Mở bộ lọc →</span></div><div class="check-card"><div class="count">169</div><h3>Chưa xác định tuyến thu</h3><p>Dòng doanh thu chưa gắn tài khoản nhận tiền.</p><span class="mini-link">Đối soát ngay →</span></div></div><div class="panel" style="margin-top:18px"><div class="panel-head"><div><h3>Trạng thái kỳ lương</h3><div class="panel-sub">6 bước kiểm tra tự động</div></div><span class="badge gold">Chưa khóa</span></div><div class="progress-list">${[["Tổng doanh thu khớp bảng nguồn",100],["Phân bổ doanh thu hợp lệ",96],["Thông tin tài khoản nhân sự",91],["Ngày GDTC và trạng thái thu",97],["Công thức lương & thuế",100],["Phiếu lương cá nhân",90]].map(x=>`<div class="progress-row"><strong>${x[0]}</strong><div class="progress-track"><div class="progress-fill" style="width:${x[1]}%"></div></div><span>${x[1]}%</span></div>`).join("")}</div></div>`;
}
function render(){
  ensureAccountNav();
  const user=currentUser();
  if(!user){renderLogin();return}
  applyUserScope(user);
  navVisibility();
  ensureMobileLogoutButton();
  $("#pageTitle").textContent=roles[state.role].title;
  const roleSelect=$("#roleSelect");
  if(roleSelect){
    roleSelect.innerHTML=`<option>${user.name} · ${accountRoleLabels[user.role]||user.role}</option>`;
    roleSelect.disabled=true;
  }
  const topLogoutBtn=$("#topLogoutBtn");
  if(topLogoutBtn)topLogoutBtn.onclick=logout;
  const mobileSidebarLogout=$("#mobileSidebarLogout");
  if(mobileSidebarLogout)mobileSidebarLogout.onclick=logout;
  const foot=document.querySelector(".sidebar-foot strong");if(foot)foot.textContent=`Dữ liệu ${$("#periodSelect")?.value||"Tháng 07/2026"}`;
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===state.page));
  const pages={dashboard,hrDashboard:hrOverviewPage,transactions:transactionPage,alerts:accountantAlertsPage,commissionReceipts:commissionReceiptsPage,customers:customerTrackingPage,people:peoplePage,notifications:notificationsPage,tracking:trackingPage,teamTracking:teamTrackingPage,payroll:payrollPage,managerPayroll:managerPayrollPage,regionManagerPayrolls:directorRegionManagerPayrollPage,reconcile:reconcilePage,settings:hrCatalogSettings,accounts:accountsPage};
  $("#content").innerHTML=pages[state.page]()+mobileBottomNav();
  bindPageEvents();
}
function bindPageEvents(){
  const accountForm=$("#accountForm");if(accountForm)accountForm.onsubmit=saveAccount;
  const logoutBtn=$("#logoutBtn");if(logoutBtn)logoutBtn.onclick=logout;
  const accountQuery=$("#accountQuery");if(accountQuery)accountQuery.oninput=e=>{state.accountQuery=e.target.value;resetPagination("accounts");accountsPageUpdate("accountQuery")};
  const accountTeamFilter=$("#accountTeamFilter");if(accountTeamFilter)accountTeamFilter.onchange=e=>{state.accountTeamFilter=e.target.value;resetPagination("accounts");accountsPageUpdate("accountTeamFilter")};
  const accountRegionFilter=$("#accountRegionFilter");if(accountRegionFilter)accountRegionFilter.onchange=e=>{state.accountRegionFilter=e.target.value;resetPagination("accounts");accountsPageUpdate("accountRegionFilter")};
  const clearAccountFilters=$("#clearAccountFilters");if(clearAccountFilters)clearAccountFilters.onclick=()=>{state.accountQuery="";state.accountTeamFilter="";state.accountRegionFilter="";resetPagination("accounts");accountsPageUpdate("accountQuery")};
  const accountEmployeeCode=$("#accountEmployeeCode");if(accountEmployeeCode){
    accountEmployeeCode.oninput=e=>fillAccountCreateFromEmployee(e.target.value);
    accountEmployeeCode.onchange=e=>fillAccountCreateFromEmployee(e.target.value);
  }
  document.querySelectorAll(".account-field").forEach(el=>el.onchange=e=>updateAccountField(e.target));
  document.querySelectorAll(".account-status").forEach(select=>select.onchange=e=>updateAccountStatus(e.target));
  document.querySelectorAll(".account-reset").forEach(btn=>btn.onclick=e=>resetAccountPassword(e.target.dataset.id));
  document.querySelectorAll(".account-delete").forEach(btn=>btn.onclick=e=>deleteAccount(e.target.dataset.id));
  document.querySelectorAll(".receipt-state-field").forEach(input=>{
    input.oninput=e=>{state[e.target.dataset.field]=e.target.value;commissionReceiptsPageUpdate(e.target.id)};
    input.onchange=e=>{state[e.target.dataset.field]=e.target.value;commissionReceiptsPageUpdate(e.target.id)};
  });
  const receiptQuery=$("#receiptQuery");if(receiptQuery)receiptQuery.oninput=e=>{state.receiptQuery=e.target.value;commissionReceiptsPageUpdate("receiptQuery")};
  const receiptOwnerQuery=$("#receiptOwnerQuery");if(receiptOwnerQuery)receiptOwnerQuery.oninput=e=>{state.receiptOwnerQuery=e.target.value;commissionReceiptsPageUpdate("receiptOwnerQuery")};
  const receiptRoomQuery=$("#receiptRoomQuery");if(receiptRoomQuery)receiptRoomQuery.oninput=e=>{state.receiptRoomQuery=e.target.value;commissionReceiptsPageUpdate("receiptRoomQuery")};
  const receiptMonth=$("#receiptMonth");if(receiptMonth)receiptMonth.onchange=e=>{state.receiptMonth=e.target.value;commissionReceiptsPageUpdate("receiptMonth")};
  const receiptTeam=$("#receiptTeam");if(receiptTeam)receiptTeam.onchange=e=>{state.receiptTeam=e.target.value;commissionReceiptsPageUpdate("receiptTeam")};
  const receiptRegion=$("#receiptRegion");if(receiptRegion)receiptRegion.onchange=e=>{state.receiptRegion=e.target.value;commissionReceiptsPageUpdate("receiptRegion")};
  const receiptStatus=$("#receiptStatus");if(receiptStatus)receiptStatus.onchange=e=>{state.receiptStatus=e.target.value;commissionReceiptsPageUpdate("receiptStatus")};
  const resetReceipt=$("#resetReceiptForm");if(resetReceipt)resetReceipt.onclick=()=>resetCommissionReceiptForm();
  const printReceipt=$("#printCommissionReceipt");if(printReceipt)printReceipt.onclick=()=>window.print();
  const confirmSent=$("#confirmReceiptSent");if(confirmSent)confirmSent.onclick=confirmReceiptSent;
  const customerForm=$("#customerLeadForm");if(customerForm)customerForm.onsubmit=saveCustomerLead;
  const customerQuery=$("#customerQuery");if(customerQuery)customerQuery.oninput=e=>{state.customerQuery=e.target.value;resetPagination("customers");customerPageUpdate("customerQuery")};
  const customerBudgetMin=$("#customerBudgetMin");if(customerBudgetMin)customerBudgetMin.oninput=e=>{state.customerBudgetMin=e.target.value;resetPagination("customers");customerPageUpdate("customerBudgetMin")};
  const customerBudgetMax=$("#customerBudgetMax");if(customerBudgetMax)customerBudgetMax.oninput=e=>{state.customerBudgetMax=e.target.value;resetPagination("customers");customerPageUpdate("customerBudgetMax")};
  const customerDistrictFilter=$("#customerDistrictFilter");if(customerDistrictFilter)customerDistrictFilter.onchange=e=>{state.customerDistrictFilter=e.target.value;resetPagination("customers");render()};
  const customerStatus=$("#customerStatus");if(customerStatus)customerStatus.onchange=e=>{state.customerStatus=e.target.value;resetPagination("customers");render()};
  const customerTemperature=$("#customerTemperature");if(customerTemperature)customerTemperature.onchange=e=>{state.customerTemperature=e.target.value;resetPagination("customers");render()};
  const customerFollowFilter=$("#customerFollowFilter");if(customerFollowFilter)customerFollowFilter.onchange=e=>{state.customerFollowFilter=e.target.value;resetPagination("customers");render()};
  const clearCustomerFilters=$("#clearCustomerFilters");if(clearCustomerFilters)clearCustomerFilters.onclick=()=>{state.customerQuery="";state.customerStatus="";state.customerTemperature="";state.customerFollowFilter="";state.customerBudgetMin="";state.customerBudgetMax="";state.customerDistrictFilter="";resetPagination("customers");render()};
  document.querySelectorAll(".customer-field").forEach(input=>input.onchange=e=>updateCustomerLeadField(e.target));
  document.querySelectorAll(".customer-district-menu input").forEach(input=>input.onchange=e=>updateCustomerLeadDistricts(e.target));
  document.querySelectorAll(".customer-delete").forEach(btn=>btn.onclick=e=>deleteCustomerLead(e.target.dataset.id));
  document.querySelectorAll("[data-action='new-transaction']").forEach(b=>b.onclick=()=>{
    if(isPayrollMonthLocked(selectedPeriodMonth())){showToast("Kỳ lương đã chốt, không thể thêm giao dịch");return}
    $("#modalBackdrop").hidden=false;
  });
  document.querySelectorAll("[data-page-link]").forEach(b=>b.onclick=()=>{state.page=b.dataset.pageLink;render()});
  document.querySelectorAll("[data-mobile-page]").forEach(b=>b.onclick=()=>{state.page=b.dataset.mobilePage;document.querySelector(".sidebar")?.classList.remove("open");render()});
  document.querySelectorAll("[data-mobile-menu]").forEach(b=>b.onclick=()=>document.querySelector(".sidebar")?.classList.toggle("open"));
  document.querySelectorAll("[data-mobile-tx-filter]").forEach(btn=>btn.onclick=()=>{
    const type=btn.dataset.mobileTxFilter;
    state.statusFilter=type==="deposit"?"Giao dịch cọc":type==="gdtc"?"GDTC":"";
    state.overdueFilter=type==="late"?"payment":"";
    resetPagination("transactions");
    transactionPageUpdate();
  });
  const search=$("#searchTransactions");if(search)search.oninput=e=>{state.query=e.target.value;resetPagination("transactions");transactionPageUpdate("searchTransactions")};
  const ownerQuery=$("#ownerQuery");if(ownerQuery)ownerQuery.oninput=e=>{state.ownerQuery=e.target.value;resetPagination("transactions");transactionPageUpdate("ownerQuery")};
  const teamFilter=$("#teamFilter");if(teamFilter)teamFilter.onchange=e=>{state.teamFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const regionFilter=$("#regionFilter");if(regionFilter)regionFilter.onchange=e=>{state.regionFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const statusFilter=$("#statusFilter");if(statusFilter)statusFilter.onchange=e=>{state.statusFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const thuMoneyFilter=$("#thuMoneyFilter");if(thuMoneyFilter)thuMoneyFilter.onchange=e=>{state.thuMoneyFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const collectionDateFilter=$("#collectionDateFilter");if(collectionDateFilter)collectionDateFilter.onchange=e=>{state.collectionDateFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const gdtcMonthFilter=$("#gdtcMonthFilter");if(gdtcMonthFilter)gdtcMonthFilter.onchange=e=>{state.gdtcMonthFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const overdueFilter=$("#overdueFilter");if(overdueFilter)overdueFilter.onchange=e=>{state.overdueFilter=e.target.value;resetPagination("transactions");transactionPageUpdate()};
  const overviewRegionFilter=$("#overviewRegionFilter");if(overviewRegionFilter)overviewRegionFilter.onchange=e=>{state.overviewRegionFilter=e.target.value;state.overviewTeamFilter="";resetPagination("dashboard");render()};
  const overviewTeamFilter=$("#overviewTeamFilter");if(overviewTeamFilter)overviewTeamFilter.onchange=e=>{state.overviewTeamFilter=e.target.value;resetPagination("dashboard");render()};
  const clearOverviewFilters=$("#clearOverviewFilters");if(clearOverviewFilters)clearOverviewFilters.onclick=()=>{state.overviewRegionFilter="";state.overviewTeamFilter="";resetPagination("dashboard");render()};
  document.querySelectorAll(".cell-input:not(.account-field):not(.account-status):not(.manager-kpi-performance)").forEach(el=>el.onchange=e=>updateTransactionField(e.target));
  const payrollCodes=$("#payrollCodes");if(payrollCodes)payrollCodes.oninput=e=>{state.payrollCodes=e.target.value;resetPagination("payroll");payrollPageUpdate()};
  const payrollTeam=$("#payrollTeam");if(payrollTeam)payrollTeam.onchange=e=>{state.payrollTeam=e.target.value;resetPagination("payroll");render()};
  const payrollRegion=$("#payrollRegion");if(payrollRegion)payrollRegion.onchange=e=>{state.payrollRegion=e.target.value;resetPagination("payroll");render()};
  const payrollStatusFilter=$("#payrollStatusFilter");if(payrollStatusFilter)payrollStatusFilter.onchange=e=>{state.payrollStatusFilter=e.target.value;resetPagination("payroll");render()};
  const managerPayrollTeam=$("#managerPayrollTeam");if(managerPayrollTeam)managerPayrollTeam.onchange=e=>{state.managerPayrollTeam=e.target.value;resetPagination("managerPayroll");render()};
  const managerPayrollRegion=$("#managerPayrollRegion");if(managerPayrollRegion)managerPayrollRegion.onchange=e=>{state.managerPayrollRegion=e.target.value;resetPagination("managerPayroll");render()};
  const clearManagerPayrollFilters=$("#clearManagerPayrollFilters");if(clearManagerPayrollFilters)clearManagerPayrollFilters.onclick=()=>{state.managerPayrollTeam="";state.managerPayrollRegion="";resetPagination("managerPayroll");render()};
  const trackingQuery=$("#trackingQuery");if(trackingQuery)trackingQuery.oninput=e=>{state.trackingQuery=e.target.value;resetPagination("tracking");trackingPageUpdate()};
  const trackingYear=$("#trackingYear");if(trackingYear)trackingYear.onchange=e=>{state.trackingYear=e.target.value;resetPagination("tracking");render()};
  const trackingTeam=$("#trackingTeam");if(trackingTeam)trackingTeam.onchange=e=>{state.trackingTeam=e.target.value;resetPagination("tracking");render()};
  const trackingRegion=$("#trackingRegion");if(trackingRegion)trackingRegion.onchange=e=>{state.trackingRegion=e.target.value;resetPagination("tracking");render()};
  const regionManagerPayrollQuery=$("#regionManagerPayrollQuery");if(regionManagerPayrollQuery)regionManagerPayrollQuery.oninput=e=>{state.regionManagerPayrollQuery=e.target.value;resetPagination("regionManagerPayrolls");regionManagerPayrollPageUpdate()};
  const regionManagerPayrollManager=$("#regionManagerPayrollManager");if(regionManagerPayrollManager)regionManagerPayrollManager.onchange=e=>{state.regionManagerPayrollManager=e.target.value;resetPagination("regionManagerPayrolls");render()};
  const regionManagerPayrollRegion=$("#regionManagerPayrollRegion");if(regionManagerPayrollRegion)regionManagerPayrollRegion.onchange=e=>{state.regionManagerPayrollRegion=e.target.value;resetPagination("regionManagerPayrolls");render()};
  const clearRegionManagerPayrollFilters=$("#clearRegionManagerPayrollFilters");if(clearRegionManagerPayrollFilters)clearRegionManagerPayrollFilters.onclick=()=>{state.regionManagerPayrollQuery="";state.regionManagerPayrollManager="";state.regionManagerPayrollRegion="";resetPagination("regionManagerPayrolls");render()};
  const regionManagerProfitYear=$("#regionManagerProfitYear");if(regionManagerProfitYear)regionManagerProfitYear.onchange=e=>{state.regionManagerProfitYear=e.target.value;resetPagination("regionManagerPayrolls");render()};
  const addRegionProfitTransferBtn=$("#addRegionProfitTransfer");if(addRegionProfitTransferBtn)addRegionProfitTransferBtn.onclick=addRegionProfitTransfer;
  document.querySelectorAll(".region-profit-transfer-field").forEach(input=>input.onchange=e=>updateRegionProfitTransfer(e.target));
  document.querySelectorAll(".region-profit-transfer-delete").forEach(btn=>btn.onclick=e=>deleteRegionProfitTransfer(e.target.dataset.id));
  document.querySelectorAll(".qlkv-team-setting").forEach(select=>select.onchange=e=>updateRegionManagerTeam(e.target));
  document.querySelectorAll(".manager-kpi-performance").forEach(input=>input.onchange=e=>updateTeamManagerKpiPerformance(e.target));
  const teamTrackingQuery=$("#teamTrackingQuery");if(teamTrackingQuery)teamTrackingQuery.oninput=e=>{state.teamTrackingQuery=e.target.value;resetPagination("teamTracking");teamTrackingPageUpdate()};
  const teamTrackingYear=$("#teamTrackingYear");if(teamTrackingYear)teamTrackingYear.onchange=e=>{state.teamTrackingYear=e.target.value;resetPagination("teamTracking");render()};
  const teamTrackingTeam=$("#teamTrackingTeam");if(teamTrackingTeam)teamTrackingTeam.onchange=e=>{state.teamTrackingTeam=e.target.value;resetPagination("teamTracking");render()};
  const teamTrackingRegion=$("#teamTrackingRegion");if(teamTrackingRegion)teamTrackingRegion.onchange=e=>{state.teamTrackingRegion=e.target.value;resetPagination("teamTracking");render()};
  const closeFiltered=$("#closePayrollFiltered");if(closeFiltered)closeFiltered.onclick=()=>setPayrollStatus("Đã chốt lương");
  const payFiltered=$("#payPayrollFiltered");if(payFiltered)payFiltered.onclick=()=>setPayrollStatus("Đã thanh toán lương");
  const resetFiltered=$("#resetPayrollFiltered");if(resetFiltered)resetFiltered.onclick=()=>setPayrollStatus("Chưa chốt");
  const hrQuery=$("#hrQuery");if(hrQuery)hrQuery.oninput=e=>{state.hrQuery=e.target.value;resetPagination("people");hrPageUpdate()};
  const hrTeam=$("#hrTeam");if(hrTeam)hrTeam.onchange=e=>{state.hrTeam=e.target.value;resetPagination("people");render()};
  const hrRegion=$("#hrRegion");if(hrRegion)hrRegion.onchange=e=>{state.hrRegion=e.target.value;resetPagination("people");render()};
  const hrStatus=$("#hrStatus");if(hrStatus)hrStatus.onchange=e=>{state.hrStatus=e.target.value;resetPagination("people");render()};
  const hrEmploymentStatus=$("#hrEmploymentStatus");if(hrEmploymentStatus)hrEmploymentStatus.onchange=e=>{state.hrEmploymentStatus=e.target.value;resetPagination("people");render()};
  const hrForm=$("#hrEmployeeForm");if(hrForm)hrForm.onsubmit=saveHrEmployee;
  if(hrForm?.team&&hrForm?.region)hrForm.team.onchange=()=>{if(teamRegionMap[hrForm.team.value])hrForm.region.value=teamRegionMap[hrForm.team.value]};
  document.querySelectorAll(".hr-field").forEach(input=>input.onchange=e=>updateHrField(e.target));
  document.querySelectorAll(".hr-coef").forEach(input=>input.onchange=e=>updateHrCoef(e.target));
  document.querySelectorAll(".hr-approve").forEach(btn=>btn.onclick=e=>approveHrRaise(e.target.dataset.code));
  document.querySelectorAll(".hr-coef-filter").forEach(btn=>btn.onclick=e=>{state.hrCoef=e.target.dataset.coef;resetPagination("people");render()});
  document.querySelectorAll(".hr-delete").forEach(btn=>btn.onclick=e=>deleteHrEmployee(e.target.dataset.code));
  document.querySelectorAll(".hr-history").forEach(btn=>btn.onclick=e=>showHrHistory(e.target.dataset.code));
  document.querySelectorAll(".catalog-remove").forEach(btn=>btn.onclick=e=>removeCatalogItem(e.target.dataset.type,e.target.dataset.value));
  document.querySelectorAll(".team-region-setting").forEach(select=>select.onchange=e=>updateTeamRegion(e.target));
  document.querySelectorAll(".team-manager-setting").forEach(input=>input.onchange=e=>updateTeamManager(e.target));
  document.querySelectorAll(".region-owner-setting").forEach(input=>input.onchange=e=>updateRegionOwner(e.target));
  document.querySelectorAll(".kpi-setting").forEach(input=>input.onchange=e=>updateKpiSetting(e.target));
  document.querySelectorAll(".manager-salary-setting").forEach(input=>input.onchange=e=>updateManagerSalarySetting(e.target));
  document.querySelectorAll(".region-manager-setting").forEach(input=>input.onchange=e=>updateRegionManagerSetting(e.target));
  document.querySelectorAll(".company-manager-setting").forEach(input=>input.onchange=e=>updateCompanyManagerSetting(e.target));
  const addTeam=$("#addTeamCatalog");if(addTeam)addTeam.onclick=()=>addCatalogItem("team",$("#newTeamName")?.value);
  const addRegion=$("#addRegionCatalog");if(addRegion)addRegion.onclick=()=>addCatalogItem("region",$("#newRegionName")?.value);
  const approveAllHr=$("#approveAllHrFiltered");if(approveAllHr)approveAllHr.onclick=approveAllHrFiltered;
  const deleteFilteredHr=$("#deleteFilteredHr");if(deleteFilteredHr)deleteFilteredHr.onclick=deleteFilteredHrPeople;
  document.querySelectorAll(".ranking-filter").forEach(btn=>btn.onclick=()=>{state.rankingFilter=btn.dataset.rankingFilter;resetPagination("dashboard");render()});
  document.querySelectorAll(".payroll-deduction").forEach(input=>input.onchange=e=>updatePayrollDeduction(e.target));
  document.querySelectorAll(".payroll-advance").forEach(input=>input.onchange=e=>updatePayrollAdvance(e.target));
  const exportOverview=$("#exportOverviewExcel");if(exportOverview)exportOverview.onclick=exportOverviewExcel;
  const importTransactions=$("#importTransactionsCsv");if(importTransactions)importTransactions.onclick=()=>pickImportFile(importTransactionsCsv);
  const deleteLastImport=$("#deleteLastImport");if(deleteLastImport)deleteLastImport.onclick=deleteLastTransactionImport;
  const deleteFiltered=$("#deleteFilteredTransactions");if(deleteFiltered)deleteFiltered.onclick=deleteFilteredTransactions;
  const exportTransactions=$("#exportTransactionsExcel");if(exportTransactions)exportTransactions.onclick=exportTransactionsExcel;
  const exportPayroll=$("#exportPayrollExcel");if(exportPayroll)exportPayroll.onclick=exportPayrollExcel;
  const exportBankPayroll=$("#exportBankPayrollExcel");if(exportBankPayroll)exportBankPayroll.onclick=exportBankPayrollExcel;
  const exportRegionManagerPayroll=$("#exportRegionManagerPayrollExcel");if(exportRegionManagerPayroll)exportRegionManagerPayroll.onclick=exportRegionManagerPayrollExcel;
  const importHr=$("#importHrCsv");if(importHr)importHr.onclick=()=>pickImportFile(importHrCsv);
  const exportHr=$("#exportHrExcel");if(exportHr)exportHr.onclick=exportHrExcel;
  const run=$("#runCheck");if(run)run.onclick=()=>showToast("Đã kiểm tra lại: tổng doanh thu đang khớp dữ liệu nguồn");
  const slip=$("#downloadPayslip");if(slip)slip.onclick=()=>showToast("Phiếu lương mẫu đã sẵn sàng để xuất PDF");
  bindPaginationEvents();
}
function pickImportFile(handler){
  const input=document.createElement("input");
  input.type="file";
  input.accept=".xlsx,.xls,.csv,.tsv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,text/tab-separated-values";
  input.onchange=()=>input.files?.[0]&&readImportFile(input.files[0],handler);
  input.click();
}
function readImportFile(file,handler){
  const reader=new FileReader();
  const isExcel=/\.(xlsx|xls)$/i.test(file.name);
  reader.onload=()=>{
    if(isExcel){
      if(!window.XLSX){showToast("Thiếu thư viện đọc Excel, vui lòng tải lại trang");return}
      const workbook=XLSX.read(new Uint8Array(reader.result),{type:"array",cellDates:true});
      const sheet=workbook.Sheets[workbook.SheetNames[0]];
      const rows=XLSX.utils.sheet_to_json(sheet,{header:1,defval:"",raw:true});
      handler(rowsToDelimited(rows),file.name);
      return;
    }
    handler(String(reader.result||""),file.name);
  };
  reader.onerror=()=>showToast("Không đọc được file import");
  if(isExcel)reader.readAsArrayBuffer(file);else reader.readAsText(file,"utf-8");
}
function rowsToDelimited(rows){
  const cellValue=value=>{
    if(value instanceof Date&&!Number.isNaN(value.getTime())){
      return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`;
    }
    return String(value??"");
  };
  return rows.map(row=>row.map(value=>`"${cellValue(value).replace(/"/g,'""')}"`).join("\t")).join("\n");
}
function detectDelimiter(line){
  const counts=[["\t",(line.match(/\t/g)||[]).length],[";",(line.match(/;/g)||[]).length],[",",(line.match(/,/g)||[]).length]];
  return counts.sort((a,b)=>b[1]-a[1])[0][0]||",";
}
function parseDelimited(text){
  const clean=String(text||"").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n").replace(/\r/g,"\n");
  const delimiter=detectDelimiter(clean.split("\n")[0]||"");
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<clean.length;i++){
    const ch=clean[i],next=clean[i+1];
    if(ch==='"'&&quoted&&next==='"'){cell+='"';i++;continue}
    if(ch==='"'){quoted=!quoted;continue}
    if(ch===delimiter&&!quoted){row.push(cell.trim());cell="";continue}
    if(ch==="\n"&&!quoted){row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell="";continue}
    cell+=ch;
  }
  row.push(cell.trim());if(row.some(Boolean))rows.push(row);
  return rows;
}
function importTable(text){
  const rows=parseDelimited(text);
  if(rows.length<2)return [];
  const headers=rows[0].map(normalizeImportKey);
  return rows.slice(1).map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]??""])));
}
function normalizeImportKey(value){
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d").replace(/[^a-z0-9]/g,"");
}
function normalizeCatalogKey(value){
  return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d").replace(/[^a-z0-9]/g,"").trim();
}
function findCatalogMatch(list,value){
  const key=normalizeCatalogKey(value);
  return list.find(item=>normalizeCatalogKey(item)===key)||"";
}
function sameCatalogValue(a,b){
  return normalizeCatalogKey(a)===normalizeCatalogKey(b);
}
function getImportValue(row,aliases){
  for(const alias of aliases){
    const value=row[normalizeImportKey(alias)];
    if(value!==undefined&&String(value).trim()!=="")return String(value).trim();
  }
  return "";
}
function normalizeImportDate(value){
  const raw=String(value||"").trim();
  if(!raw)return "";
  const toIso=(year,month,day)=>{
    year=Number(year);month=Number(month);day=Number(day);
    if(year<100)year+=2000;
    if(!year||month<1||month>12||day<1||day>31)return "";
    return `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
  };
  if(/^\d{4}-\d{1,2}-\d{1,2}$/.test(raw)){
    const [year,month,day]=raw.split("-");
    return toIso(year,month,day);
  }
  if(/^\d+(\.\d+)?$/.test(raw)){
    const serial=Number(raw);
    if(serial>20000&&serial<80000){
      const date=new Date(Math.round((serial-25569)*86400*1000));
      return toIso(date.getUTCFullYear(),date.getUTCMonth()+1,date.getUTCDate());
    }
  }
  const match=raw.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/);
  if(match){
    const first=Number(match[1]),second=Number(match[2]);
    if(first>12)return toIso(match[3],second,first);
    if(second>12)return toIso(match[3],first,second);
    return toIso(match[3],second,first);
  }
  const parsed=new Date(raw);
  if(!Number.isNaN(parsed.getTime()))return toIso(parsed.getFullYear(),parsed.getMonth()+1,parsed.getDate());
  return raw;
}
function normalizeImportMonth(value){
  const raw=String(value||"").trim();
  if(!raw)return "";
  if(/^\d{4}-\d{2}$/.test(raw))return raw;
  const match=raw.match(/(\d{1,2})[\/.-](\d{4})/);
  if(match)return `${match[2]}-${match[1].padStart(2,"0")}`;
  return raw;
}
function normalizeImportPercent(value,fallback=0){
  const raw=String(value||"").trim();
  if(!raw)return fallback;
  const number=toNumber(raw);
  if(!number)return fallback;
  return raw.includes("%")||number>1?number/100:number;
}
function ensureImportCatalog(team,region){
  const cleanRegion=String(region||"").trim();
  const cleanTeam=String(team||"").trim();
  const regionName=cleanRegion?(findCatalogMatch(regionCatalog,cleanRegion)||cleanRegion):"";
  const teamName=cleanTeam?(findCatalogMatch(teamCatalog,cleanTeam)||cleanTeam):"";
  if(regionName&&!regionCatalog.includes(regionName)){regionCatalog.push(regionName);regionOwnerMap[regionName]=""}
  if(teamName&&!teamCatalog.includes(teamName))teamCatalog.push(teamName);
  if(teamName&&regionName&&!teamRegionMap[teamName])teamRegionMap[teamName]=regionName;
  return {team:teamName,region:regionName};
}
function removeTransactions(predicate,label){
  if(isPayrollMonthLocked(selectedPeriodMonth())){showToast("Kỳ lương đã chốt, không thể xóa giao dịch");return}
  const count=transactions.filter(predicate).length;
  if(!count){showToast("Không có giao dịch phù hợp để xóa");return}
  if(!confirm(`Xóa ${count} giao dịch ${label}?`))return;
  for(let i=transactions.length-1;i>=0;i--)if(predicate(transactions[i]))transactions.splice(i,1);
  if(label.includes("lô import"))lastTransactionImportBatchId="";
  saveAppData();render();
  showToast(`Đã xóa ${count} giao dịch`);
}
function deleteLastTransactionImport(){
  if(!lastTransactionImportBatchId){showToast("Chưa có lô import gần nhất để xóa");return}
  removeTransactions(tx=>tx.importBatchId===lastTransactionImportBatchId,"trong lô import gần nhất");
}
function deleteFilteredTransactions(){
  const visibleIds=new Set(filteredTransactions().map(tx=>tx.id));
  removeTransactions(tx=>visibleIds.has(tx.id),"đang hiển thị theo bộ lọc hiện tại");
}
function importHrCsv(text){
  const rows=importTable(text);
  let added=0,updated=0,skipped=0;
  rows.forEach(row=>{
    const code=getImportValue(row,["Mã nhân viên","Mã NV","Ma nhan vien","Ma NV","code"]).toUpperCase();
    const name=getImportValue(row,["Họ và tên","Nhân sự","Ho ten","Nhan su","name"]);
    if(!code||!name){skipped++;return}
    const team=getImportValue(row,["Team","Phòng","Phong"]);
    const region=getImportValue(row,["Khu vực","Khu vuc","Region"]);
    const catalog=ensureImportCatalog(team,region);
    const salaryCoef=toNumber(getImportValue(row,["HSL Hiện Tại","Hệ Số Lương Hiện Tại","He so luong","salaryCoef"]))||.45;
    const startDate=normalizeImportDate(getImportValue(row,["Ngày vào làm","Ngay vao lam","startDate"]));
    const birthDate=normalizeImportDate(getImportValue(row,["Ngày sinh","Ngày tháng năm sinh","Ngay sinh","birthDate"]));
    const current=people.find(p=>p.code===code);
    const person=current||{code,revenue:0,deals:0,income:0,status:"Hồ sơ mới",salaryHistory:[],kpiHistory:{}};
    Object.assign(person,{
      code,name,
      phone:getImportValue(row,["SĐT","Số điện thoại","SDT","phone"]),
      startDate,
      birthDate,
      citizenId:getImportValue(row,["CCCD","CMND","citizenId"]),
      bankAccount:getImportValue(row,["STK","Số tài khoản","So tai khoan","bankAccount"]),
      bank:getImportValue(row,["Ngân hàng","Ngan hang","bank"]),
      team:catalog.team,
      region:catalog.region||teamRegionMap[catalog.team]||"",
      salaryCoef,
      salaryCoefSince:normalizeImportMonth(getImportValue(row,["HSL từ tháng","Tháng HSL","salaryCoefSince"]))||monthFromDate(startDate)||selectedPeriodMonth(),
      kpiTarget:coefPlan(salaryCoef).threshold,
      employmentStatus:getImportValue(row,["Tình trạng hoạt động","Tinh trang","employmentStatus"])||"Đang hoạt động",
      cccdBack:getImportValue(row,["Hình CCCD","Hinh CCCD","cccdBack"]),
      portrait:getImportValue(row,["Hình nhân sự","Hinh nhan su","portrait"])
    });
    const kpiValue=toNumber(getImportValue(row,["Doanh Thu KPI","KPI","Doanh thu KPI"]));
    if(kpiValue)person.kpiHistory[selectedPeriodMonth()]=kpiValue;
    if(!person.salaryHistory?.length)person.salaryHistory=[{month:person.salaryCoefSince,coef:person.salaryCoef,note:"Import ban đầu"}];
    defaultPeople[code]={name:person.name,team:person.team,region:person.region,bankAccount:person.bankAccount,bank:person.bank,salaryCoef:person.salaryCoef};
    payrollStatus[code]=payrollStatus[code]||"Chưa chốt";
    payrollDeductions[code]=payrollDeductions[code]||0;
    payrollAdvances[code]=payrollAdvances[code]||0;
    hrActions[code]=hrActions[code]||"Chờ duyệt";
    if(current)updated++;else{people.unshift(person);added++}
  });
  saveAppData();render();
  showToast(`Import nhân sự: thêm ${added}, cập nhật ${updated}, bỏ qua ${skipped}`);
}
function importTransactionsCsv(text){
  if(isPayrollMonthLocked(selectedPeriodMonth())){showToast("Kỳ lương đã chốt, không thể import giao dịch");return}
  const rows=importTable(text), imported=[];
  let skipped=0;
  const importBatchId=`IMPORT-${Date.now()}`;
  rows.forEach(row=>{
    const employeeCode=getImportValue(row,["Mã NV","Mã nhân viên","Ma NV","employeeCode"]).toUpperCase();
    const found=defaultPeople[employeeCode]||{};
    const team=getImportValue(row,["Team"])||found.team||"";
    const projectCommissionImport=getImportValue(row,["HH dự án","Hoa hong du an","projectCommission"]);
    const hasProjectCommissionImport=toNumber(projectCommissionImport)>0;
    const region=getImportValue(row,["Khu vực","Khu vuc","Region"])||found.region||"";
    const catalog=ensureImportCatalog(team,region);
    const tx=normalizeTransaction({
      dealType:getImportValue(row,["Tình trạng","Loại giao dịch","Tinh trang","dealType"])||"GDTC",
      depositDate:normalizeImportDate(getImportValue(row,["Ngày cọc","Ngay coc","depositDate"])),
      customer:getImportValue(row,["Khách hàng","Tên khách hàng","Khach hang","customer"]),
      phone:getImportValue(row,["SĐT","Số điện thoại","SDT","phone"]),
      ownerInfo:getImportValue(row,["Thông tin chủ nhà","Thong tin chu nha","ownerInfo"]),
      project:getImportValue(row,["Dự án","Du an","project"]),
      district:getImportValue(row,["Quận","Quan","district"]),
      room:getImportValue(row,["Phòng","Phong","room"]),
      deposit:toNumber(getImportValue(row,["Tiền cọc","Tien coc","deposit"])),
      roomPrice:toNumber(getImportValue(row,["Giá phòng","Gia phong","roomPrice"])),
      term:toNumber(getImportValue(row,["Thời hạn thuê","Thời hạn","term"]))||12,
      commissionRate:normalizeImportPercent(getImportValue(row,["% HH","Hoa hong %","commissionRate"]),.5),
      projectCommission:hasProjectCommissionImport?toNumber(projectCommissionImport):undefined,
      expectedGdtcDate:normalizeImportDate(getImportValue(row,["Ngày GDTC dự kiến","GDTC dự kiến","expectedGdtcDate"])),
      actualGdtcDate:normalizeImportDate(getImportValue(row,["Ngày GDTC thực tế","GDTC thực tế","actualGdtcDate"])),
      gdtcMonth:normalizeImportMonth(getImportValue(row,["Tháng GDTC","gdtcMonth"])),
      commissionDate:normalizeImportDate(getImportValue(row,["Ngày thu HH","Ngày Thu HH","commissionDate"])),
      saleStructure:getImportValue(row,["Mã sale / cơ cấu","Cơ cấu","saleStructure"]),
      employeeCode,
      employee:getImportValue(row,["Nhân sự","Tên nhân sự","Nhan su","employee"])||found.name||"",
      team:catalog.team,
      region:catalog.region||teamRegionMap[catalog.team]||"",
      ratio:toNumber(getImportValue(row,["Hệ số","Tỉ lệ","Tỷ lệ","ratio"]))||1,
      paymentRoute:getImportValue(row,["Thu Tiền","Thu tiền","paymentRoute"]),
      receiptSentDate:normalizeImportDate(getImportValue(row,["Ngày gửi phiếu thu","receiptSentDate"])),
      paymentDueDate:normalizeImportDate(getImportValue(row,["Lịch hẹn thanh toán","paymentDueDate"])),
      note:getImportValue(row,["Ghi chú","note"])
    });
    tx.commissionRate=normalizeImportPercent(getImportValue(row,["% HH","Hoa hong %","commissionRate"]),tx.commissionRate||.5);
    tx.importBatchId=importBatchId;
    tx.importedAt=new Date().toISOString();
    recalcTransaction(tx,!hasProjectCommissionImport);
    if(!tx.customer&&!tx.project&&!tx.employeeCode){skipped++;return}
    imported.push(tx);
  });
  if(imported.length){transactions.unshift(...imported);lastTransactionImportBatchId=importBatchId}
  saveAppData();render();
  showToast(`Import giao dịch: thêm ${imported.length}, bỏ qua ${skipped}`);
}
function saveHrEmployee(e){
  e.preventDefault();
  const form=e.target,data=Object.fromEntries(new FormData(form).entries());
  const code=String(data.code||"").trim().toUpperCase();
  if(!code){showToast("Cần nhập mã nhân viên");return}
  if(people.some(p=>p.code===code)){showToast("Mã nhân viên đã tồn tại");return}
  const cccd=form.cccdBack.files?.[0]?.name||"";
  const portrait=form.portrait.files?.[0]?.name||"";
  const salaryCoef=toNumber(data.salaryCoef),salaryCoefSince=monthFromDate(data.startDate)||selectedPeriodMonth();
  const person={code,name:data.name,phone:data.phone,startDate:data.startDate,birthDate:data.birthDate||"",citizenId:data.citizenId,bankAccount:data.bankAccount,bank:data.bank,team:data.team,region:data.region||teamRegionMap[data.team]||"",salaryCoef,salaryCoefSince,kpiTarget:coefPlan(salaryCoef).threshold,cccdBack:cccd,portrait,revenue:0,deals:0,income:0,status:"Hồ sơ mới",employmentStatus:"Đang hoạt động",codeAssignedDate:`${selectedPeriodMonth()}-01`,salaryHistory:[{month:salaryCoefSince,coef:salaryCoef,note:"Hệ số ban đầu"}],kpiHistory:{[selectedPeriodMonth()]:0}};
  people.unshift(person);
  defaultPeople[code]={name:person.name,team:person.team,region:person.region,bankAccount:person.bankAccount,bank:person.bank,salaryCoef:person.salaryCoef};
  payrollStatus[code]="Chưa chốt";
  payrollDeductions[code]=0;
  payrollAdvances[code]=0;
  hrActions[code]="Chờ duyệt";
  form.reset();
  saveAppData();
  render();
  showToast("Đã tạo hồ sơ nhân sự và mở tra cứu mã cho kế toán");
}
function updateHrCoef(input){
  const p=people.find(x=>x.code===input.dataset.code);if(!p)return;
  const nextCoef=toNumber(input.value),oldCoef=p.salaryCoef;
  if(!confirm(`Xác nhận sửa hệ số lương hiện tại của ${p.name} từ ${oldCoef} sang ${nextCoef}?`)){
    input.value=oldCoef;
    return;
  }
  p.salaryCoef=nextCoef;
  p.salaryCoefSince=selectedPeriodMonth();
  p.kpiTarget=coefPlan(p.salaryCoef).threshold||p.kpiTarget;
  p.salaryHistory.push({month:selectedPeriodMonth(),coef:p.salaryCoef,note:"HR sửa hệ số thủ công"});
  defaultPeople[p.code].salaryCoef=p.salaryCoef;
  saveAppData();
  render();
  showToast("Đã cập nhật hệ số lương");
}
function todayKey(){
  const d=currentAccountingDate();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function recordEmploymentStatusChange(p,oldStatus,nextStatus){
  if(sameCatalogValue(oldStatus,nextStatus))return;
  const date=todayKey();
  p.statusHistory=p.statusHistory||[];
  p.statusHistory.push({date,month:monthFromDate(date),from:oldStatus||"",to:nextStatus||""});
  if(isResignedEmploymentStatus(nextStatus))p.resignedDate=date;
  if(!isResignedEmploymentStatus(nextStatus))p.resignedDate="";
}
function updateHrField(input){
  const p=people.find(x=>x.code===input.dataset.code);if(!p)return;
  const field=input.dataset.field,oldValue=input.dataset.original??"";let nextValue=input.value;
  if(String(oldValue)===String(nextValue))return;
  if(field==="code"){
    const nextCode=String(nextValue||"").trim().toUpperCase();
    if(!nextCode){showToast("Mã nhân viên không được để trống");input.value=oldValue;return}
    if(people.some(x=>x.code===nextCode&&x!==p)){showToast("Mã nhân viên đã tồn tại");input.value=oldValue;return}
    if(!confirm(`Xác nhận sửa mã nhân viên của ${p.name} từ "${oldValue}" sang "${nextCode}"?`)){input.value=oldValue;return}
    const oldCode=p.code;
    p.code=nextCode;
    p.codeAssignedDate=p.codeAssignedDate||`${selectedPeriodMonth()}-01`;
    defaultPeople[nextCode]=defaultPeople[oldCode]||{name:p.name,team:p.team,region:p.region,bankAccount:p.bankAccount,bank:p.bank,salaryCoef:p.salaryCoef};
    defaultPeople[nextCode].name=p.name;defaultPeople[nextCode].team=p.team;defaultPeople[nextCode].region=p.region;defaultPeople[nextCode].bankAccount=p.bankAccount;defaultPeople[nextCode].bank=p.bank;defaultPeople[nextCode].salaryCoef=p.salaryCoef;
    delete defaultPeople[oldCode];
    payrollStatus[nextCode]=payrollStatus[oldCode]||"Chưa chốt";delete payrollStatus[oldCode];
    payrollDeductions[nextCode]=payrollDeductions[oldCode]||0;delete payrollDeductions[oldCode];
    payrollAdvances[nextCode]=payrollAdvances[oldCode]||0;delete payrollAdvances[oldCode];
    hrActions[nextCode]=hrActions[oldCode]||"Chờ duyệt";delete hrActions[oldCode];
    transactions.forEach(tx=>{if(tx.employeeCode===oldCode)tx.employeeCode=nextCode});
    saveAppData();
    render();
    showToast("Đã cập nhật mã nhân viên");
    return;
  }
  if(!confirm(`Xác nhận sửa ${field} của ${p.name} từ "${oldValue}" sang "${nextValue}"?`)){
    input.value=oldValue;
    return;
  }
  if(field==="team")nextValue=findCatalogMatch(teamCatalog,nextValue)||nextValue;
  if(field==="region")nextValue=findCatalogMatch(regionCatalog,nextValue)||nextValue;
  p[field]=nextValue;
  if(field==="team"&&teamRegionMap[nextValue])p.region=teamRegionMap[nextValue];
  if(field==="employmentStatus")recordEmploymentStatusChange(p,oldValue,nextValue);
  if(field==="employmentStatus"&&isNoCodeEmploymentStatus(oldValue)&&isWorkingEmploymentStatus(nextValue)&&!p.codeAssignedDate)p.codeAssignedDate=`${selectedPeriodMonth()}-01`;
  if(["name","team","region","bankAccount","bank","phone"].includes(field)){
    defaultPeople[p.code]={name:p.name,team:p.team,region:p.region,bankAccount:p.bankAccount,bank:p.bank,salaryCoef:p.salaryCoef};
  }
  saveAppData();
  render();
  showToast("Đã cập nhật hồ sơ nhân sự");
}
function addCatalogItem(type,value){
  const name=String(value||"").trim();
  if(!name){showToast("Cần nhập tên danh mục");return}
  const list=type==="team"?teamCatalog:regionCatalog;
  if(findCatalogMatch(list,name)){showToast("Danh mục đã tồn tại");return}
  list.push(name);
  if(type==="team"){teamRegionMap[name]=regionCatalog[0]||"";teamManagerMap[name]=""}
  if(type==="region")regionOwnerMap[name]="";
  saveAppData();
  render();
  showToast(`Đã thêm ${type==="team"?"team":"khu vực"} ${name}`);
}
function removeCatalogItem(type,value){
  const list=type==="team"?teamCatalog:regionCatalog;
  const used=people.some(p=>type==="team"?p.team===value:p.region===value);
  if(used&&!confirm(`${value} đang được dùng trong hồ sơ nhân sự. Xóa khỏi danh mục chọn sẵn nhưng vẫn giữ dữ liệu cũ trên hồ sơ?`))return;
  const index=list.indexOf(value);
  if(index>=0)list.splice(index,1);
  if(type==="team"){delete teamRegionMap[value];delete teamManagerMap[value]}
  if(type==="region")delete regionOwnerMap[value];
  if(type==="team"&&state.hrTeam===value)state.hrTeam="";
  if(type==="region"&&state.hrRegion===value)state.hrRegion="";
  if(type==="team"&&state.trackingTeam===value)state.trackingTeam="";
  if(type==="region"&&state.trackingRegion===value)state.trackingRegion="";
  if(type==="team"&&state.teamTrackingTeam===value)state.teamTrackingTeam="";
  if(type==="region"&&state.teamTrackingRegion===value)state.teamTrackingRegion="";
  saveAppData();
  render();
  showToast(`Đã xóa ${value} khỏi danh mục chọn sẵn`);
}
function updateRegionOwner(input){
  const region=input.dataset.region,oldValue=input.dataset.original||"",nextValue=input.value.trim();
  if(oldValue===nextValue)return;
  if(!confirm(`Xác nhận cập nhật người phụ trách khu vực ${region} từ "${oldValue||"Chưa có"}" sang "${nextValue||"Chưa có"}"?`)){
    input.value=oldValue;
    return;
  }
  regionOwnerMap[region]=nextValue;
  saveAppData();
  render();
  showToast(`Đã cập nhật phụ trách khu vực ${region}`);
}
function updateTeamManager(input){
  const team=input.dataset.team,oldValue=input.dataset.original||"",nextValue=input.value.trim();
  if(oldValue===nextValue)return;
  if(!confirm(`Xác nhận cập nhật Quản Lý Team ${team} từ "${managerPersonLabel(oldValue)}" sang "${managerPersonLabel(nextValue)}"?`)){
    input.value=oldValue;
    return;
  }
  if(nextValue)teamManagerMap[team]=nextValue;else delete teamManagerMap[team];
  saveAppData();
  render();
  showToast(`Đã cập nhật Quản Lý Team ${team}`);
}
function updateTeamRegion(select){
  const team=select.dataset.team,region=select.value,oldRegion=teamRegionMap[team]||"";
  if(!confirm(`Xác nhận chuyển team ${team} từ khu vực "${oldRegion}" sang "${region}"?`)){
    select.value=oldRegion;
    return;
  }
  teamRegionMap[team]=region;
  people.forEach(p=>{if(p.team===team)p.region=region});
  saveAppData();
  render();
  showToast(`Đã cập nhật khu vực cho team ${team}`);
}
function updateManagerSalarySetting(input){
  const row=managerSalarySettings.rules[toNumber(input.dataset.index)];
  if(!row)return;
  row[input.dataset.field]=input.dataset.field==="kpiRate"?toNumber(input.value)/100:toNumber(input.value);
  managerSalarySettings.rules.sort((a,b)=>toNumber(a.from)-toNumber(b.from));
  saveAppData();
  render();
  showToast("Đã cập nhật bảng lương quản lý team");
}
function updateRegionManagerSetting(input){
  const settings=regionManagerSettingsFor(input.dataset.region);
  const field=input.dataset.field;
  if(!field)return;
  const oldValue=settings[field];
  const nextValue=field.endsWith("Rate")?toNumber(input.value)/100:toNumber(input.value);
  const oldLabel=field.endsWith("Rate")?`${percentInputValue(oldValue)}%`:money(oldValue);
  const nextLabel=field.endsWith("Rate")?`${percentInputValue(nextValue)}%`:money(nextValue);
  if(!confirm(`Xác nhận cập nhật ${field} của khu vực ${input.dataset.region} từ ${oldLabel} sang ${nextLabel}?`)){
    input.value=field.endsWith("Rate")?percentInputValue(oldValue):plainNumber(oldValue);
    return;
  }
  settings[field]=nextValue;
  saveAppData();
  render();
  showToast("Đã cập nhật bảng lương QLKV");
}
function updateRegionManagerTeam(select){
  managerSalarySettings.regionManagerTeams=managerSalarySettings.regionManagerTeams||{};
  const oldValue=managerSalarySettings.regionManagerTeams[select.dataset.key]||"";
  if(!confirm(`Xác nhận cập nhật Team QLKV từ "${oldValue||"Chưa chọn"}" sang "${select.value||"Chưa chọn"}"?`)){
    select.value=oldValue;
    return;
  }
  if(select.value)managerSalarySettings.regionManagerTeams[select.dataset.key]=select.value;
  else delete managerSalarySettings.regionManagerTeams[select.dataset.key];
  saveAppData();
  render();
  showToast("Đã cập nhật Team QLKV");
}
function addRegionProfitTransfer(){
  managerSalarySettings.regionProfitTransfers=Array.isArray(managerSalarySettings.regionProfitTransfers)?managerSalarySettings.regionProfitTransfers:[];
  const regions=regionCatalog.filter(r=>!sameCatalogValue(r,"CÔNG TY"));
  const fromRegion=regions[0]||"";
  const toRegion=regions.find(r=>!sameCatalogValue(r,fromRegion))||"";
  managerSalarySettings.regionProfitTransfers.push({id:`RPT-${Date.now()}`,fromRegion,toRegion,rate:0});
  saveAppData();
  render();
  showToast("Đã thêm dòng phân bổ lợi nhuận");
}
function findRegionProfitTransfer(id){
  managerSalarySettings.regionProfitTransfers=Array.isArray(managerSalarySettings.regionProfitTransfers)?managerSalarySettings.regionProfitTransfers:[];
  return managerSalarySettings.regionProfitTransfers.find((t,index)=>(t.id||String(index))===id);
}
function updateRegionProfitTransfer(input){
  const transfer=findRegionProfitTransfer(input.dataset.id);
  if(!transfer)return;
  const field=input.dataset.field;
  const oldValue=transfer[field]??"";
  const nextValue=field==="rate"?toNumber(input.value):input.value.trim();
  const oldLabel=field==="rate"?`${oldValue||0}%`:oldValue||"Chưa có";
  const nextLabel=field==="rate"?`${nextValue||0}%`:nextValue||"Chưa có";
  if((field==="toRegion"&&sameCatalogValue(nextValue,transfer.fromRegion))||(field==="fromRegion"&&sameCatalogValue(nextValue,transfer.toRegion))){
    showToast("Khu vực nguồn và khu vực nhận phải khác nhau");
    render();
    return;
  }
  if(!confirm(`Xác nhận cập nhật phân bổ lợi nhuận từ ${oldLabel} sang ${nextLabel}?`)){
    render();
    return;
  }
  transfer[field]=nextValue;
  saveAppData();
  render();
  showToast("Đã cập nhật phân bổ lợi nhuận");
}
function deleteRegionProfitTransfer(id){
  const transfer=findRegionProfitTransfer(id);
  if(!transfer)return;
  if(!confirm(`Xác nhận xóa phân bổ từ ${transfer.fromRegion||"?"} sang ${transfer.toRegion||"?"}?`))return;
  managerSalarySettings.regionProfitTransfers=managerSalarySettings.regionProfitTransfers.filter((t,index)=>(t.id||String(index))!==id);
  saveAppData();
  render();
  showToast("Đã xóa phân bổ lợi nhuận");
}
function updateTeamManagerKpiPerformance(input){
  const team=input.dataset.team;
  const oldValue=toNumber(input.dataset.original||100);
  const nextValue=toNumber(input.value);
  if(!confirm(`Xác nhận cập nhật hiệu suất KPI team ${team} từ ${oldValue}% sang ${nextValue}%?`)){
    input.value=oldValue;
    return;
  }
  teamManagerKpiPerformanceMap[teamManagerPerformanceKey(team)]=nextValue;
  saveAppData();
  render();
  showToast(`Đã cập nhật hiệu suất KPI team ${team}`);
}
function updateCompanyManagerSetting(input){
  if(input.dataset.field!=="companyCost")return;
  const oldValue=toNumber(managerSalarySettings.companyCost);
  const nextValue=toNumber(input.value);
  if(!confirm(`Xác nhận cập nhật chi phí tổng công ty từ ${money(oldValue)} sang ${money(nextValue)}?`)){
    input.value=plainNumber(oldValue);
    return;
  }
  managerSalarySettings.companyCost=nextValue;
  saveAppData();
  render();
  showToast("Đã cập nhật chi phí tổng công ty");
}
function updateKpiSetting(input){
  const path=input.dataset.setting,value=toNumber(input.value);
  if(!confirm(`Xác nhận cập nhật cấu hình KPI "${path}" thành ${plainNumber(value)}?`)){
    render();
    return;
  }
  const parts=path.split(".");
  let target=kpiSettings;
  while(parts.length>1)target=target[parts.shift()];
  target[parts[0]]=value;
  people.forEach(p=>p.kpiTarget=coefPlan(p.salaryCoef).threshold||0);
  saveAppData();
  render();
  showToast("Đã cập nhật cấu hình KPI");
}
function approveHrRaise(code){
  const p=people.find(x=>x.code===code);if(!p)return;
  const review=hrReviewForPerson(p);
  if(!review.canIncrease){showToast("Nhân sự chưa đủ điều kiện duyệt tăng hệ số");return}
  if(!confirm(`Xác nhận duyệt tăng hệ số cho ${p.name} từ ${fmtCoef(p.salaryCoef)} lên ${fmtCoef(review.nextCoef)}?`))return;
  p.salaryCoef=toNumber(review.nextCoef);
  p.salaryCoefSince=selectedPeriodMonth();
  p.kpiTarget=coefPlan(p.salaryCoef).threshold||0;
  p.salaryHistory.push({month:selectedPeriodMonth(),coef:p.salaryCoef,note:`Duyệt tăng hệ số từ ${fmtCoef(review.current)} lên ${fmtCoef(p.salaryCoef)}`});
  defaultPeople[p.code].salaryCoef=p.salaryCoef;
  hrActions[p.code]="Chờ duyệt";
  saveAppData();
  render();
  showToast(`Đã duyệt tăng hệ số lên ${fmtCoef(p.salaryCoef)}. KPI phấn đấu mới đã được cập nhật`);
}
function approveAllHrFiltered(){
  const targets=filteredHrPeople().filter(p=>hrReviewForPerson(p).canIncrease);
  if(!targets.length){showToast("Không có nhân sự đủ điều kiện trong bộ lọc hiện tại");return}
  if(!confirm(`Xác nhận duyệt tăng hệ số cho ${targets.length} nhân sự theo bộ lọc hiện tại?`))return;
  targets.forEach(p=>{
    const review=hrReviewForPerson(p);
    p.salaryCoef=toNumber(review.nextCoef);
    p.salaryCoefSince=selectedPeriodMonth();
    p.kpiTarget=coefPlan(p.salaryCoef).threshold||0;
    p.salaryHistory.push({month:selectedPeriodMonth(),coef:p.salaryCoef,note:`Duyệt hàng loạt từ ${fmtCoef(review.current)} lên ${fmtCoef(p.salaryCoef)}`});
    defaultPeople[p.code].salaryCoef=p.salaryCoef;
    hrActions[p.code]="Chờ duyệt";
  });
  saveAppData();
  render();
  showToast(`Đã duyệt tăng hệ số cho ${targets.length} nhân sự`);
}
function editHrEmployee(code){
  const p=people.find(x=>x.code===code);if(!p)return;
  const nextStartDate=prompt("Ngày vào làm",p.startDate||"");if(nextStartDate===null)return;
  const nextName=prompt("Họ và tên",p.name);if(nextName===null)return;
  const nextCitizenId=prompt("CCCD",p.citizenId||"");if(nextCitizenId===null)return;
  const nextTeam=prompt("Team",p.team);if(nextTeam===null)return;
  const nextRegion=prompt("Khu vực",p.region);if(nextRegion===null)return;
  const nextBankAccount=prompt("STK",p.bankAccount||"");if(nextBankAccount===null)return;
  const nextBank=prompt("Ngân hàng",p.bank||"");if(nextBank===null)return;
  const nextStatus=prompt("Tình trạng hoạt động: Đang hoạt động / Đã Nghỉ / Chưa mã",p.employmentStatus||"Đang hoạt động");if(nextStatus===null)return;
  if(!confirm(`Xác nhận sửa hồ sơ nhân sự ${p.name}?`))return;
  p.startDate=nextStartDate.trim()||p.startDate;
  p.name=nextName.trim()||p.name;
  p.citizenId=nextCitizenId.trim();
  p.team=nextTeam.trim()||p.team;
  p.region=nextRegion.trim()||p.region;
  p.bankAccount=nextBankAccount.trim();
  p.bank=nextBank.trim();
  const oldStatus=p.employmentStatus;
  p.employmentStatus=["Đang hoạt động","Đã Nghỉ","Chưa mã"].includes(nextStatus.trim())?nextStatus.trim():p.employmentStatus;
  recordEmploymentStatusChange(p,oldStatus,p.employmentStatus);
  if(isNoCodeEmploymentStatus(oldStatus)&&isWorkingEmploymentStatus(p.employmentStatus)&&!p.codeAssignedDate)p.codeAssignedDate=`${selectedPeriodMonth()}-01`;
  defaultPeople[p.code]={name:p.name,team:p.team,region:p.region,bankAccount:p.bankAccount,bank:p.bank,salaryCoef:p.salaryCoef};
  saveAppData();
  render();
  showToast("Đã sửa hồ sơ nhân sự");
}
function deleteHrEmployee(code){
  const p=people.find(x=>x.code===code);if(!p)return;
  if(!confirm(`Xác nhận xóa vĩnh viễn hồ sơ nhân sự ${p.name} (${p.code})?`))return;
  removeHrEmployeeRecord(p);
  saveAppData();
  render();
  showToast("Đã xóa hồ sơ nhân sự");
}
function removeHrEmployeeRecord(p){
  const code=p.code;
  const index=people.findIndex(x=>x.code===code);
  if(index>=0)people.splice(index,1);
  delete defaultPeople[code];
  delete payrollStatus[code];
  delete payrollDeductions[code];
  delete payrollAdvances[code];
  delete hrActions[code];
}
function hasActiveHrDeleteFilter(){
  return Boolean(String(state.hrQuery||"").trim()||state.hrTeam||state.hrRegion||state.hrEmploymentStatus||state.hrStatus||state.hrCoef);
}
function deleteFilteredHrPeople(){
  const targets=filteredHrPeople();
  if(!targets.length){showToast("Không có nhân sự nào theo bộ lọc hiện tại");return}
  if(!hasActiveHrDeleteFilter()){showToast("Vui lòng chọn ít nhất một bộ lọc trước khi xóa hàng loạt");return}
  const preview=targets.slice(0,8).map(p=>`${p.name} (${p.code})`).join(", ");
  const more=targets.length>8?` và ${targets.length-8} nhân sự khác`:"";
  if(!confirm(`Xác nhận xóa vĩnh viễn ${targets.length} nhân sự theo bộ lọc hiện tại?\n${preview}${more}`))return;
  const typed=prompt(`Nhập XOA ${targets.length} để xác nhận xóa nhân sự theo bộ lọc`);
  if(typed!==`XOA ${targets.length}`){showToast("Đã hủy xóa nhân sự theo bộ lọc");return}
  targets.forEach(removeHrEmployeeRecord);
  saveAppData();
  render();
  showToast(`Đã xóa ${targets.length} hồ sơ nhân sự theo bộ lọc`);
}
function showHrHistory(code){
  const p=people.find(x=>x.code===code);if(!p)return;
  const salaryLines=(p.salaryHistory||[]).map(h=>`${periodLabel(h.month)}: hệ số ${h.coef} - ${h.note}`).join("\n");
  const statusHistory=[...(p.statusHistory||[])];
  if(p.resignedDate&&!statusHistory.some(h=>h.to==="Đã Nghỉ"&&h.date===p.resignedDate)){
    statusHistory.push({date:p.resignedDate,month:monthFromDate(p.resignedDate),from:"",to:"Đã Nghỉ"});
  }
  const statusLines=statusHistory.map(h=>{
    const dateLabel=h.date?fmtDate(h.date):periodLabel(h.month);
    const change=h.from?`${h.from} → ${h.to}`:h.to;
    return `${dateLabel}: ${change}`;
  }).join("\n");
  const resignedLine=p.resignedDate?`\nNgày nghỉ hiện tại: ${fmtDate(p.resignedDate)}`:"";
  alert(`Lịch sử nhân sự - ${p.name}\n\nLịch sử hệ số lương:\n${salaryLines||"Chưa có lịch sử"}\n\nLịch sử trạng thái:\n${statusLines||"Chưa có lịch sử trạng thái"}${resignedLine}`);
}
function updatePayrollDeduction(input){
  payrollDeductions[input.dataset.code]=toNumber(input.value);
  saveAppData();
  render();
  showToast("Đã cập nhật Trừ Doanh thu");
}
function updatePayrollAdvance(input){
  payrollAdvances[input.dataset.code]=toNumber(input.value);
  saveAppData();
  render();
  showToast("Đã cập nhật Ứng lương");
}
function updateTransactionField(el){
  const tx=transactions.find(x=>x.id===el.dataset.id);if(!tx)return;
  if(isTransactionLocked(tx)){
    el.value=el.dataset.original??el.value;
    showToast("Giao dịch đã khóa vì kỳ lương đã chốt");
    transactionPageUpdate();
    return;
  }
  const field=el.dataset.field, oldValue=el.dataset.original??"", nextValue=moneyFields.includes(field)?toNumber(el.value):el.value;
  const oldLabel=moneyFields.includes(field)?formatMoneyInput(oldValue):oldValue;
  const newLabel=moneyFields.includes(field)?formatMoneyInput(nextValue):nextValue;
  if(String(oldValue)!==String(nextValue)&&!confirm(`Xác nhận thay đổi ${field} từ "${oldLabel}" sang "${newLabel}"?`)){
    el.value=moneyFields.includes(field)?formatMoneyInput(oldValue):oldValue;
    return;
  }
  const numeric=["deposit","roomPrice","term","commissionRate","ratio","projectCommission","depositRevenue","gdtcRevenue","vat","netRevenue"];
  tx[field]=numeric.includes(field)?toNumber(nextValue):nextValue;
  if(field==="employeeCode"&&defaultPeople[tx.employeeCode]){
    tx.employee=defaultPeople[tx.employeeCode].name;
    tx.team=defaultPeople[tx.employeeCode].team;
    tx.region=defaultPeople[tx.employeeCode].region;
    showToast("Đã tự điền nhân sự từ mã "+tx.employeeCode);
  }
  if(field==="actualGdtcDate")tx.gdtcMonth=tx.actualGdtcDate?monthFromDate(tx.actualGdtcDate):"";
  if(["roomPrice","commissionRate","ratio","dealType"].includes(field))recalcTransaction(tx);
  if(field==="projectCommission")recalcTransaction(tx,false);
  if(field==="gdtcRevenue"){
    tx.vat=Math.round(toNumber(tx.gdtcRevenue)*.1);
    tx.netRevenue=Math.max(0,Math.round(toNumber(tx.gdtcRevenue)-toNumber(tx.vat)));
  }
  if(field==="vat")tx.netRevenue=Math.max(0,Math.round(toNumber(tx.gdtcRevenue)-toNumber(tx.vat)));
  normalizeTransaction(tx);
  saveAppData();
  transactionPageUpdate();
  showToast("Đã cập nhật dòng giao dịch");
}
function transactionPageUpdate(focusId="searchTransactions"){
  const active=$("#"+focusId);
  const caret=active?.selectionStart;
  $("#content").innerHTML=transactionPage()+mobileBottomNav();
  bindPageEvents();
  const next=$("#"+focusId);
  next?.focus();
  if(next&&caret!==null)next.setSelectionRange(caret,caret);
}
function commissionReceiptsPageUpdate(focusId="receiptQuery"){
  const el=$("#"+focusId);
  const caret=el?.selectionStart;
  $("#content").innerHTML=commissionReceiptsPage()+mobileBottomNav();
  bindPageEvents();
  const next=$("#"+focusId);
  next?.focus();
  if(next&&caret!==null&&next.setSelectionRange&&["text","search","tel","url","password","email"].includes(next.type||"text"))next.setSelectionRange(caret,caret);
}
function resetCommissionReceiptForm(){
  state.receiptQuery="";
  state.receiptRoomQuery="";
  state.receiptTeam="";
  state.receiptRegion="";
  state.receiptStatus="";
  state.receiptMonth="";
  state.receiptNo="";
  state.receiptDate="";
  state.receiptRecipient="Chủ đầu tư (CĐT) và BQL tòa nhà";
  state.receiptCdtSigner="";
  state.receiptCompanySigner="NGUYỄN VĂN TƯƠI";
  state.receiptNote="";
  state.receiptSupportAmount="";
  state.receiptAccountName="CÔNG TY TNHH THƯƠNG MẠI DỊCH VỤ MQHOUSE GROUP";
  state.receiptAccountNumber="2006411";
  state.receiptBank="TMCP Công Thương Việt Nam (VietinBank) - CN4";
  commissionReceiptsPageUpdate("receiptQuery");
  showToast("Đã reset mẫu phiếu thu hoa hồng");
}
function payrollPageUpdate(){
  const caret=$("#payrollCodes")?.selectionStart;
  $("#content").innerHTML=payrollPage()+mobileBottomNav();
  bindPageEvents();
  const s=$("#payrollCodes");
  s?.focus();
  if(s&&caret!==null)s.setSelectionRange(caret,caret);
}
function customerPageUpdate(focusId="customerQuery"){
  const active=$("#"+focusId);
  const caret=active?.selectionStart;
  $("#content").innerHTML=customerTrackingPage()+mobileBottomNav();
  bindPageEvents();
  const next=$("#"+focusId);
  next?.focus();
  if(next&&caret!==null&&next.setSelectionRange)next.setSelectionRange(caret,caret);
}
function hrPageUpdate(){
  const caret=$("#hrQuery")?.selectionStart;
  $("#content").innerHTML=peoplePage()+mobileBottomNav();
  bindPageEvents();
  const s=$("#hrQuery");
  s?.focus();
  if(s&&caret!==null)s.setSelectionRange(caret,caret);
}
function trackingPageUpdate(){
  const caret=$("#trackingQuery")?.selectionStart;
  $("#content").innerHTML=trackingPage()+mobileBottomNav();
  bindPageEvents();
  const s=$("#trackingQuery");
  s?.focus();
  if(s&&caret!==null)s.setSelectionRange(caret,caret);
}
function teamTrackingPageUpdate(){
  const caret=$("#teamTrackingQuery")?.selectionStart;
  $("#content").innerHTML=teamTrackingPage()+mobileBottomNav();
  bindPageEvents();
  const s=$("#teamTrackingQuery");
  s?.focus();
  if(s&&caret!==null)s.setSelectionRange(caret,caret);
}
function regionManagerPayrollPageUpdate(){
  const caret=$("#regionManagerPayrollQuery")?.selectionStart;
  $("#content").innerHTML=directorRegionManagerPayrollPage()+mobileBottomNav();
  bindPageEvents();
  const s=$("#regionManagerPayrollQuery");
  s?.focus();
  if(s&&caret!==null)s.setSelectionRange(caret,caret);
}
function accountsPageUpdate(focusId="accountQuery"){
  const el=$("#"+focusId);
  const caret=el?.selectionStart;
  $("#content").innerHTML=accountsPage()+mobileBottomNav();
  bindPageEvents();
  const next=$("#"+focusId);
  next?.focus();
  if(next&&caret!==null)next.setSelectionRange(caret,caret);
}
function accountsPage(){
  if(!canManageAccounts())return `<div class="panel account-panel"><h3>Không có quyền quản lý tài khoản</h3></div>`;
  const user=currentUser();
  const allowedRoles=roleCreateRules[user.role]||[];
  const createEmployeeOptions=people.map(p=>`<option value="${p.code}">${p.name} · ${p.team||"-"} · ${p.region||"-"}</option>`).join("");
  const teamOptions=`<option value="">Không chọn</option>${teamCatalog.map(t=>`<option value="${t}">${t}</option>`).join("")}`;
  const regionOptions=`<option value="">Không chọn</option>${regionCatalog.map(r=>`<option value="${r}">${r}</option>`).join("")}`;
  const roleOptions=allowedRoles.map(r=>`<option value="${r}">${accountRoleLabels[r]||r}</option>`).join("");
  const accountTeamOptions=[...new Set(authUsers.map(u=>u.team).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const accountRegionOptions=[...new Set(authUsers.map(u=>u.region).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
  const query=state.accountQuery.trim().toLowerCase();
  const filteredUsers=authUsers.filter(u=>{
    const person=people.find(p=>p.code===u.employeeCode);
    const text=[u.username,u.name,u.employeeCode,u.team,u.region,person?.name,person?.code].join(" ").toLowerCase();
    return (!query||text.includes(query))&&
      (!state.accountTeamFilter||u.team===state.accountTeamFilter)&&
      (!state.accountRegionFilter||u.region===state.accountRegionFilter);
  });
  const optionList=(opts,value,empty="Tất cả")=>`<option value="">${empty}</option>${opts.map(o=>`<option value="${o}" ${value===o?"selected":""}>${o}</option>`).join("")}`;
  const accountEmployeeOptions=(value)=>`<option value="">Không gắn</option>${people.map(p=>`<option value="${p.code}" ${value===p.code?"selected":""}>${p.code} - ${p.name}</option>`).join("")}`;
  const accountTeamSelect=(value)=>`<option value="">Không chọn</option>${teamCatalog.map(t=>`<option value="${t}" ${value===t?"selected":""}>${t}</option>`).join("")}`;
  const accountRegionSelect=(value)=>`<option value="">Không chọn</option>${regionCatalog.map(r=>`<option value="${r}" ${value===r?"selected":""}>${r}</option>`).join("")}`;
  const roleSelectFor=(u)=>{
    const roleChoices=[u.role,...allowedRoles.filter(r=>r!==u.role)];
    const disabled=u.id===user.id||!allowedRoles.includes(u.role);
    return `<select class="cell-input account-field" data-id="${u.id}" data-field="role" ${disabled?"disabled":""}>${roleChoices.map(r=>`<option value="${r}" ${u.role===r?"selected":""}>${accountRoleLabels[r]||r}</option>`).join("")}</select>`;
  };
  const pg=paginateRows("accounts",filteredUsers);
  const rows=pg.items.map(u=>`<tr><td><input class="cell-input account-field account-username-input" data-id="${u.id}" data-field="username" value="${u.username}" data-original="${u.username}" ${u.id===user.id?"disabled":""}><div class="muted">${u.id}</div></td><td><input class="cell-input account-field" data-id="${u.id}" data-field="name" value="${u.name}" data-original="${u.name}"></td><td>${roleSelectFor(u)}</td><td><select class="cell-input account-field" data-id="${u.id}" data-field="employeeCode">${accountEmployeeOptions(u.employeeCode)}</select></td><td><select class="cell-input account-field" data-id="${u.id}" data-field="team">${accountTeamSelect(u.team)}</select></td><td><select class="cell-input account-field" data-id="${u.id}" data-field="region">${accountRegionSelect(u.region)}</select></td><td><select class="cell-input account-status" data-id="${u.id}" ${u.id===user.id?"disabled":""}><option value="active" ${u.status!=="locked"?"selected":""}>Đang hoạt động</option><option value="locked" ${u.status==="locked"?"selected":""}>Khóa</option></select></td><td><div class="hr-row-actions"><button class="btn ghost account-reset" data-id="${u.id}">Reset MK</button><button class="btn ghost account-delete" data-id="${u.id}" ${u.id===user.id?"disabled":""}>Xóa</button></div></td></tr>`).join("");
  const filters=`<div class="account-filters"><input class="search" id="accountQuery" placeholder="Tìm mã nhân viên, tên, tài khoản..." value="${state.accountQuery}"><label class="filter-field"><span>Team</span><select id="accountTeamFilter">${optionList(accountTeamOptions,state.accountTeamFilter)}</select></label><label class="filter-field"><span>Khu vực</span><select id="accountRegionFilter">${optionList(accountRegionOptions,state.accountRegionFilter)}</select></label><button class="btn ghost" id="clearAccountFilters">Xóa lọc</button></div>`;
  return `<div class="section-title"><div><h2>Quản lý tài khoản</h2><p>${user.role==="admin"?"Admin tổng tạo và quản lý tất cả tài khoản":"Hành chính nhân sự tạo tài khoản Sale, Quản lý Team, Quản lý Khu Vực"}</p></div></div><div class="panel account-panel"><div class="panel-head"><div><h3>Tạo tài khoản mới</h3><div class="panel-sub">Tài khoản tạo tại đây dùng để đăng nhập theo vai trò thật</div></div></div><form id="accountForm" class="account-form"><label>Tài khoản<input name="username" required></label><label>Mật khẩu<input name="password" type="password" required></label><label>Họ tên<input name="name" required></label><label>Vai trò<select name="role">${roleOptions}</select></label><label>Mã nhân sự<input name="employeeCode" id="accountEmployeeCode" list="accountEmployeeList" placeholder="Gõ mã NV hoặc tên..."><datalist id="accountEmployeeList">${createEmployeeOptions}</datalist></label><label>Team quản lý<select name="team" id="accountCreateTeam">${teamOptions}</select></label><label>Khu vực quản lý<select name="region" id="accountCreateRegion">${regionOptions}</select></label><button class="btn primary">Tạo tài khoản</button></form></div><div class="panel rank-panel account-table-panel"><div class="panel-head"><div><h3>Danh sách tài khoản</h3><div class="panel-sub">${filteredUsers.length}/${authUsers.length} tài khoản đang hiển thị</div></div><button class="btn ghost" id="logoutBtn">Đăng xuất</button></div>${filters}<div class="table-wrap"><table class="rank-table account-table"><thead><tr><th>Tài khoản</th><th>Họ tên</th><th>Vai trò</th><th>Mã NV</th><th>Team</th><th>Khu vực</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${rows||`<tr><td colspan="8" class="muted">Không có tài khoản theo bộ lọc</td></tr>`}</tbody></table></div>${paginationBar("accounts",pg)}</div>`;
}
function saveAccount(e){
  e.preventDefault();
  const creator=currentUser();
  const allowed=roleCreateRules[creator?.role]||[];
  const data=Object.fromEntries(new FormData(e.target).entries());
  const username=String(data.username||"").trim();
  const password=String(data.password||"").trim();
  if(!allowed.includes(data.role)){showToast("Không có quyền tạo vai trò này");return}
  if(authUsers.some(u=>u.username.toLowerCase()===username.toLowerCase())){showToast("Tài khoản đã tồn tại");return}
  const person=people.find(p=>p.code===data.employeeCode);
  const team=data.team||person?.team||"";
  const region=data.region||person?.region||teamRegionMap[team]||"";
  const nextUser={id:"U-"+Date.now(),username,password,name:data.name,role:data.role,employeeCode:data.employeeCode||"",team,region,status:"active",createdBy:creator?.username||"system"};
  const scopeError=accountScopeError(nextUser);
  if(scopeError){showToast(scopeError);return}
  authUsers.push(nextUser);
  saveAuthUsers();
  e.target.reset();
  render();
  showToast("Đã tạo tài khoản "+username);
}
function updateAccountStatus(select){
  const account=authUsers.find(u=>u.id===select.dataset.id);
  if(!account)return;
  account.status=select.value;
  saveAuthUsers();
  showToast("Đã cập nhật trạng thái tài khoản");
}
function updateAccountField(el){
  const account=authUsers.find(u=>u.id===el.dataset.id);
  if(!account)return;
  const field=el.dataset.field;
  const oldValue=account[field]??"";
  let nextValue=String(el.value||"").trim();
  if(String(oldValue)===nextValue)return;
  if(field==="username"){
    if(!nextValue){showToast("Tài khoản không được để trống");el.value=oldValue;return}
    if(authUsers.some(u=>u!==account&&u.username.toLowerCase()===nextValue.toLowerCase())){showToast("Tên tài khoản đã tồn tại");el.value=oldValue;return}
  }
  if(field==="role"&&!((roleCreateRules[currentUser()?.role]||[]).includes(nextValue))){
    showToast("Không có quyền gán vai trò này");
    el.value=oldValue;
    return;
  }
  const candidate={...account,[field]:nextValue};
  if(field==="employeeCode"){
    const person=people.find(p=>sameCatalogValue(p.code,nextValue));
    if(person){
      candidate.name=person.name||candidate.name;
      candidate.team=person.team||candidate.team;
      candidate.region=person.region||teamRegionMap[candidate.team]||candidate.region;
    }
  }
  if(field==="team"&&teamRegionMap[nextValue])candidate.region=teamRegionMap[nextValue];
  const scopeError=accountScopeError(candidate);
  if(scopeError){showToast(scopeError);el.value=oldValue;return}
  if(!confirm(`Xác nhận sửa ${field} của tài khoản ${account.username} từ "${oldValue||"Không có"}" sang "${nextValue||"Không có"}"?`)){
    el.value=oldValue;
    return;
  }
  account[field]=nextValue;
  if(field==="employeeCode"){
    const person=people.find(p=>p.code===nextValue);
    if(person){
      account.name=person.name||account.name;
      account.team=person.team||account.team;
      account.region=person.region||teamRegionMap[account.team]||account.region;
    }
  }
  if(field==="team"&&teamRegionMap[nextValue])account.region=teamRegionMap[nextValue];
  saveAuthUsers();
  render();
  showToast("Đã cập nhật thông tin tài khoản");
}
function fillAccountCreateFromEmployee(code){
  const person=people.find(p=>p.code===code);
  if(!person)return;
  const form=$("#accountForm");
  if(!form)return;
  if(!form.name.value)form.name.value=person.name||"";
  if(form.team)form.team.value=person.team||"";
  if(form.region)form.region.value=person.region||teamRegionMap[person.team]||"";
}
function resetAccountPassword(id){
  const account=authUsers.find(u=>u.id===id);
  if(!account)return;
  const next=prompt("Nhập mật khẩu mới cho "+account.username,"123456");
  if(!next)return;
  account.password=next;
  saveAuthUsers();
  showToast("Đã reset mật khẩu tài khoản "+account.username);
}
function deleteAccount(id){
  const user=currentUser();
  if(id===user?.id){showToast("Không thể xóa tài khoản đang đăng nhập");return}
  const account=authUsers.find(u=>u.id===id);
  if(!account||!confirm("Xóa tài khoản "+account.username+"?"))return;
  authUsers=authUsers.filter(u=>u.id!==id);
  saveAuthUsers();
  render();
  showToast("Đã xóa tài khoản");
}
function showToast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
document.querySelectorAll(".nav-item").forEach(b=>b.onclick=()=>{state.page=b.dataset.page;document.querySelector(".sidebar").classList.remove("open");render()});
$("#roleSelect").onchange=e=>{state.role=e.target.value;state.page=state.role==="hr"?"people":"dashboard";state.query="";render();showToast("Đã chuyển sang vai trò "+roles[state.role].name)};
$("#periodSelect").onchange=()=>{render();showToast("Đã chuyển kỳ dữ liệu "+$("#periodSelect").value)};
$("#mobileMenu").onclick=()=>document.querySelector(".sidebar").classList.toggle("open");
$("#closeModal").onclick=$("#cancelModal").onclick=()=>$("#modalBackdrop").hidden=true;
$("#modalBackdrop").onclick=e=>{if(e.target===$("#modalBackdrop"))$("#modalBackdrop").hidden=true};
function updateFormTotals(){
  const form=$("#transactionForm");if(!form)return;
  const base=Object.fromEntries(new FormData(form).entries());
  const commission=Math.round(toNumber(base.roomPrice)*toNumber(base.commissionRate));
  form.projectCommission.value=commission||"";
  form.querySelectorAll(".allocation-row").forEach(row=>{
    const ratio=toNumber(row.querySelector("[name='ratio[]']").value);
    const depositRevenue=Math.round(commission*ratio);
    const isGdtc=base.dealType==="GDTC"||base.dealType==="Đã Thu HH";
    const gdtcRevenue=isGdtc?depositRevenue:0;
    const vat=Math.round(gdtcRevenue*.1);
    row.querySelector("[name='depositRevenue[]']").value=depositRevenue||"";
    row.querySelector("[name='gdtcRevenue[]']").value=gdtcRevenue||"";
    row.querySelector("[name='vat[]']").value=vat||"";
    row.querySelector("[name='netRevenue[]']").value=gdtcRevenue-vat||"";
  });
}
function bindTransactionForm(){
  const form=$("#transactionForm");if(!form)return;
  fillFormMonthOptions();
  form.oninput=updateFormTotals;form.onchange=e=>{
    if(e.target.name==="actualGdtcDate")form.gdtcMonth.value=e.target.value?monthFromDate(e.target.value):"";
    if(e.target.name==="employeeCode[]"){
      const row=e.target.closest(".allocation-row");
      if(fillEmployeeFields(e.target.value,row))showToast("Đã tự điền tên, team và khu vực");
    }
    updateFormTotals();
  };
  form.addEventListener("blur",e=>{
    if(e.target.name!=="employeeCode[]")return;
    fillEmployeeFields(e.target.value,e.target.closest(".allocation-row"));
    updateFormTotals();
  },true);
  $("#addAllocation").onclick=()=>{
    const row=$("#allocationList .allocation-row").cloneNode(true);
    row.querySelectorAll("input").forEach(input=>{input.value=input.name==="ratio[]"?"0":""});
    $("#allocationList").appendChild(row);
    updateFormTotals();
  };
  $("#allocationList").onclick=e=>{
    if(!e.target.classList.contains("remove-allocation"))return;
    if(document.querySelectorAll(".allocation-row").length===1){showToast("Cần giữ ít nhất một dòng sale");return}
    e.target.closest(".allocation-row").remove();updateFormTotals();
  };
  updateFormTotals();
}
$("#transactionForm").onsubmit=e=>{
  e.preventDefault();
  if(isPayrollMonthLocked(selectedPeriodMonth())){showToast("Kỳ lương đã chốt, không thể thêm giao dịch");return}
  const form=e.target,f=new FormData(form),base=Object.fromEntries(f.entries());
  const rows=[...form.querySelectorAll(".allocation-row")];
  rows.reverse().forEach(row=>{
    const tx=normalizeTransaction({
      depositDate:base.depositDate,date:fmtDate(base.depositDate),dealType:base.dealType,customer:base.customer,phone:base.phone,project:base.project,district:base.district,room:base.room,
      deposit:toNumber(base.deposit),roomPrice:toNumber(base.roomPrice),term:toNumber(base.term),commissionRate:toNumber(base.commissionRate),projectCommission:toNumber(base.projectCommission),
      expectedGdtcDate:base.expectedGdtcDate,actualGdtcDate:"",gdtcMonth:"",commissionDate:"",ownerInfo:base.ownerInfo,saleStructure:base.saleStructure,
      employeeCode:row.querySelector("[name='employeeCode[]']").value,employee:row.querySelector("[name='employee[]']").value,team:row.querySelector("[name='team[]']").value,region:row.querySelector("[name='region[]']").value,
      ratio:toNumber(row.querySelector("[name='ratio[]']").value),paymentRoute:"",status:base.dealType,note:base.note
    });
    transactions.unshift(tx);
  });
  saveAppData();
  $("#modalBackdrop").hidden=true;state.page="transactions";render();showToast(`Đã lưu ${rows.length} dòng giao dịch sale độc lập`);
};
bindTransactionForm();
fillDistrictOptions();
populatePeriodOptions();
render();




