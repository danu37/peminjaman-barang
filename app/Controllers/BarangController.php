<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;
use App\Services\LogService;

final class BarangController extends BaseController
{
    public function index(): never
    {
        $db=Database::connection();$where=[];$values=[];
        if(!empty($_GET['search'])){$where[]='(b.nama_barang LIKE ? OR b.kode_barang LIKE ? OR b.barcode LIKE ?)';$q='%'.$_GET['search'].'%';$values=[$q,$q,$q];}
        if(!empty($_GET['kondisi'])){$where[]='b.kondisi=?';$values[]=$_GET['kondisi'];}
        if(isset($_GET['id_kategori']) && ctype_digit((string)$_GET['id_kategori'])){$where[]='b.id_kategori=?';$values[]=(int)$_GET['id_kategori'];}
        $sql='SELECT b.*,k.nama_kategori FROM barang b JOIN kategori k ON k.id_kategori=b.id_kategori'.($where?' WHERE '.implode(' AND ',$where):'').' ORDER BY b.id_barang DESC';
        $page=max(1,(int)($_GET['page']??1));$limit=15;$offset=($page-1)*$limit;
        $count=$db->prepare('SELECT COUNT(*) FROM barang b'.($where?' WHERE '.implode(' AND ',$where):''));$count->execute($values);$total=(int)$count->fetchColumn();
        $stmt=$db->prepare($sql.' LIMIT ? OFFSET ?');foreach($values as $i=>$v)$stmt->bindValue($i+1,$v);$stmt->bindValue(count($values)+1,$limit,\PDO::PARAM_INT);$stmt->bindValue(count($values)+2,$offset,\PDO::PARAM_INT);$stmt->execute();
        Response::success(['items'=>$stmt->fetchAll(),'pagination'=>['page'=>$page,'per_page'=>$limit,'total'=>$total]]);
    }
    public function show(array $p): never
    {
        $s=Database::connection()->prepare('SELECT b.*,k.nama_kategori FROM barang b JOIN kategori k ON k.id_kategori=b.id_kategori WHERE b.id_barang=?');$s->execute([$this->id($p)]);$r=$s->fetch();if(!$r)Response::error('Barang tidak ditemukan.',404);Response::success($r);
    }
    public function barcode(array $p): never
    {
        $code=trim((string)$p['code']);
        $db=Database::connection();
        // Barcode UNIT-{id_barang}-{nomor} dicetak berbeda untuk setiap unit stok.
        // ID barang membuat kode tetap dapat dipetakan tanpa menambah tabel ke skema.
        if(preg_match('/^UNIT-(\\d+)-(\\d{4,})$/',$code,$unitCode) && (int)$unitCode[1]>0 && (int)$unitCode[2]>0){
            $s=$db->prepare('SELECT b.*,k.nama_kategori FROM barang b JOIN kategori k ON k.id_kategori=b.id_kategori WHERE b.id_barang=? LIMIT 1');
            $s->execute([(int)$unitCode[1]]);
        }else{
            $s=$db->prepare('SELECT b.*,k.nama_kategori FROM barang b JOIN kategori k ON k.id_kategori=b.id_kategori WHERE b.barcode=? OR b.kode_barang=? LIMIT 1');
            $s->execute([$code,$code]);
        }
        $r=$s->fetch();if(!$r)Response::error('Barcode tidak ditemukan.',404);Response::success($r);
    }
    public function store(array $p, array $user): never
    {
        $d=$this->body();$this->validate($d,['id_kategori'=>'required|integer|min:1','kode_barang'=>'required|string|max:20','barcode'=>'nullable|string|max:30','nama_barang'=>'required|string|max:100','stok'=>'required|integer|min:0','kondisi'=>'sometimes|in:baik,rusak ringan,rusak berat','keterangan'=>'nullable|string|max:255']);
        $kode=trim((string)$d['kode_barang']);
        $nama=trim((string)$d['nama_barang']);
        $barcode=isset($d['barcode']) && trim((string)$d['barcode'])!=='' ? trim((string)$d['barcode']) : $kode;
        $db=Database::connection();
        $s=$db->prepare('INSERT INTO barang(id_kategori,kode_barang,barcode,nama_barang,stok,kondisi,keterangan) VALUES(?,?,?,?,?,?,?)');
        try{$s->execute([$d['id_kategori'],$kode,$barcode,$nama,$d['stok'],$d['kondisi']??'baik',$d['keterangan']??null]);}
        catch(\PDOException $e){if($e->getCode()==='23000')Response::error('Kode barang/barcode duplikat atau kategori tidak valid.',422);throw $e;}
        $newId=(int)$db->lastInsertId();
        LogService::record((int)$user['id_user'],'TAMBAH BARANG',"Menambahkan barang {$kode} - {$nama}");
        Response::success(['id_barang'=>$newId],'Barang berhasil ditambahkan',201);
    }
    public function update(array $p, array $user): never
    {
        $id=$this->id($p);$d=$this->body();$this->validate($d,['id_kategori'=>'sometimes|integer|min:1','kode_barang'=>'sometimes|required|string|max:20','barcode'=>'nullable|string|max:30','nama_barang'=>'sometimes|required|string|max:100','stok'=>'sometimes|integer|min:0','kondisi'=>'sometimes|in:baik,rusak ringan,rusak berat','keterangan'=>'nullable|string|max:255']);
        $fields=['id_kategori','kode_barang','barcode','nama_barang','stok','kondisi','keterangan'];$sets=[];$vals=[];
        foreach($fields as $f)if(array_key_exists($f,$d)){
            $val=$d[$f];
            if($f==='barcode' && is_string($val) && trim($val)==='') $val=null;
            $sets[]="$f=?";$vals[]=$val;
        }
        if(!$sets)Response::error('Tidak ada data untuk diperbarui.',422);
        $vals[]=$id;$s=Database::connection()->prepare('UPDATE barang SET '.implode(',',$sets).' WHERE id_barang=?');
        try{$s->execute($vals);}catch(\PDOException $e){if($e->getCode()==='23000')Response::error('Kode/barcode duplikat atau kategori tidak valid.',422);throw $e;}
        if(!$this->exists($id))Response::error('Barang tidak ditemukan.',404);
        LogService::record((int)$user['id_user'],'EDIT BARANG',"Memperbarui data barang ID {$id}");
        Response::success(null,'Barang berhasil diperbarui');
    }
    public function destroy(array $p, array $user): never
    {
        $id=$this->id($p);
        $db=Database::connection();

        $infoStmt=$db->prepare('SELECT kode_barang, nama_barang FROM barang WHERE id_barang=? LIMIT 1');
        $infoStmt->execute([$id]);
        $item=$infoStmt->fetch();
        if(!$item)Response::error('Barang tidak ditemukan.',404);

        $activeStmt=$db->prepare("SELECT COUNT(*) FROM peminjaman WHERE id_barang=? AND status IN ('menunggu','disetujui')");
        $activeStmt->execute([$id]);
        $activeCount=(int)$activeStmt->fetchColumn();
        if($activeCount>0){
            Response::error('Barang tidak dapat dihapus karena masih sedang dipinjam atau memiliki pengajuan menunggu.',409);
        }

        $db->beginTransaction();
        try{
            $delRet=$db->prepare('DELETE pg FROM pengembalian pg JOIN peminjaman p ON p.id_peminjaman=pg.id_peminjaman WHERE p.id_barang=?');
            $delRet->execute([$id]);

            $delLoan=$db->prepare('DELETE FROM peminjaman WHERE id_barang=?');
            $delLoan->execute([$id]);

            $delItem=$db->prepare('DELETE FROM barang WHERE id_barang=?');
            $delItem->execute([$id]);

            $db->commit();
        }catch(\Throwable $e){
            if($db->inTransaction())$db->rollBack();
            Response::error('Gagal menghapus barang karena masih terikat relasi data.',409);
        }

        LogService::record((int)$user['id_user'],'HAPUS BARANG',"Menghapus barang {$item['kode_barang']} - {$item['nama_barang']}");
        Response::success(null,'Barang berhasil dihapus');
    }
    private function exists(int $id):bool{$s=Database::connection()->prepare('SELECT 1 FROM barang WHERE id_barang=?');$s->execute([$id]);return(bool)$s->fetchColumn();}
}
