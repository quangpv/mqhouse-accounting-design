# AGENTS.md

## Pham vi du an
- Day la du an web ke toan quan tri MQHouse, dang chay dang prototype/local bang `index.html`, `app.js`, `styles.css`.
- Ung dung hien tap trung vao doanh thu, giao dich, doi soat, luong, KPI sale, team, khu vuc va phan quyen theo vai tro.
- Khi lam viec trong du an nay, uu tien tinh dung dan cua so lieu va luong nghiep vu hon viec refactor code cho dep.

## Cach lam viec
- Khi nguoi dung moi trao doi van de, hoi y tuong, nho phan tich hoac chua noi ro "OK sua", "dong y", "tien hanh", "sua di", thi chi duoc tu van/phan tich/de xuat, khong tu y sua file.
- Truoc moi thay doi code, giao dien, cong thuc, du lieu mau hoac cau truc file, phai tom tat phuong an ngan gon va cho nguoi dung xac nhan.
- Chi duoc sua file sau khi nguoi dung xac nhan ro rang.
- Doc cac file lien quan truoc khi sua, dac biet la `app.js` neu thay doi logic nghiep vu.
- Sua dung pham vi nguoi dung yeu cau; tranh refactor lon hoac doi cau truc toan bo ung dung neu khong can thiet.
- Giu nguyen giao dien, luong dieu huong va quyen truy cap hien co neu nguoi dung khong yeu cau thay doi.
- Khong xoa du lieu mau, danh muc, cong thuc, template, tai san trong `assets/`, `templates/`, `tools/` neu chua co ly do ro rang.
- Neu thay code hoac file da bi sua truoc do, khong revert tuy tien; hay lam viec tren hien trang.

## Nghiep vu can bao ve
- Can than voi cac cong thuc: doanh thu, tien coc, GDTC, hoa hong du an, VAT, doanh thu thuan, luong, KPI, he so luong, thuong, chuyen loi nhuan khu vuc.
- Khi sua cong thuc hoac bang bao cao, xem xet anh huong den:
  - Ky du lieu/thang bao cao.
  - Vai tro dang xem: admin, giam doc, ke toan, hanh chinh nhan su, sale, quan ly team, quan ly khu vuc.
  - Loc theo nhan su, team, khu vuc, quan, du an va loai giao dich.
  - Lam tron tien VND va dinh dang so.
- Khong tu bia so lieu. Neu can gia dinh, ghi ro gia dinh trong cau tra loi.
- Neu mot chi tieu co nhieu cach hieu, hoi lai truoc khi doi logic lon.

## Quy tac front-end
- Day la giao dien quan tri van hanh, uu tien ro rang, de quet mat va de thao tac.
- Khong bien man hinh nghiep vu thanh landing page/marketing page.
- Khong lam UI qua mau me hoac trang tri khong phuc vu tac vu.
- Bao dam text khong tran nut, khong de cac khoi UI chong len nhau tren desktop va mobile.
- Neu them nut/chuc nang moi, dat nhan ro nghia theo nghiep vu ke toan/quan tri.

## Code style
- Uu tien pattern san co trong `app.js`, `styles.css`, `index.html`.
- Khong them framework hoac dependency moi khi project dang la web tinh, tru khi nguoi dung yeu cau ro.
- Dat ten ham/bien gan voi nghiep vu, vi du: revenue, commission, payroll, kpi, region, team.
- Tach helper khi logic tinh toan lap lai hoac co rui ro sai so.
- Comment ngan gon khi cong thuc/nghiep vu kho hieu.

## Kiem tra
- Vi project co the chay bang cach mo `index.html`, hay uu tien kiem tra tren trinh duyet neu thay doi UI/hanh vi.
- Sau khi sua cong thuc, kiem tra it nhat cac truong hop: gia tri 0, so am/huy giao dich, thieu du lieu, giao dich GDTC, da thu hoa hong, nhieu vai tro.
- Sau khi sua giao dien, kiem tra desktop va mobile neu co the.
- Neu khong chay duoc kiem tra, noi ro ly do va rui ro con lai.

## Bao mat va du lieu
- Khong log hoac hien thi thong tin nhay cam neu khong can thiet: tai khoan ngan hang, so dien thoai, luong chi tiet, token, mat khau.
- Khong dua du lieu that vao vi du/test neu co the dung du lieu gia lap.
- Khi lam import/export Excel/CSV/template, giu nguyen ten cot, thu tu cot va don vi tinh neu nguoi dung khong yeu cau thay doi.

## Cach tra loi voi nguoi dung
- Tra loi bang tieng Viet, than thien, ngan gon.
- Sau khi sua xong, neu ro: neu file da sua, nghiep vu bi anh huong, va cach da kiem tra.
- Neu chua chac nghiep vu, hoi lai bang cau hoi ngan truoc khi sua lon.
