<?php
namespace App\Controllers;

use App\Core\Database;
use App\Core\Response;

final class KategoriController extends BaseController
{
    public function index(): never
    {
        $db = Database::connection();
        $sql = 'SELECT k.*,COUNT(b.id_barang) jumlah_barang FROM kategori k LEFT JOIN barang b ON b.id_kategori=k.id_kategori';
        $params = [];
        if (!empty($_GET['search'])) {
            $q = '%' . trim((string)$_GET['search']) . '%';
            $sql .= ' WHERE (k.nama_kategori LIKE ? OR k.deskripsi LIKE ?)';
            $params = [$q, $q];
        }
        $sql .= ' GROUP BY k.id_kategori ORDER BY k.nama_kategori';
        $s = $db->prepare($sql);
        $s->execute($params);
        Response::success($s->fetchAll());
    }
    public function show(array $p): never
    {
        $s=Database::connection()->prepare('SELECT * FROM kategori WHERE id_kategori=?');$s->execute([$this->id($p)]);$row=$s->fetch();
        if(!$row) Response::error('Kategori tidak ditemukan.',404); Response::success($row);
    }
    public function store(): never
    {
        $d=$this->body();$this->validate($d,['nama_kategori'=>'required|string|max:50','deskripsi'=>'nullable|string|max:255']);
        try{$s=Database::connection()->prepare('INSERT INTO kategori(nama_kategori,deskripsi) VALUES(?,?)');$s->execute([$d['nama_kategori'],$d['deskripsi']??null]);}
        catch(\PDOException $e){if($e->getCode()==='23000')Response::error('Nama kategori sudah digunakan.',422);throw $e;}
        Response::success(['id_kategori'=>(int)Database::connection()->lastInsertId()],'Kategori dibuat',201);
    }
    public function update(array $p): never
    {
        $id=$this->id($p);$d=$this->body();$this->validate($d,['nama_kategori'=>'sometimes|required|string|max:50','deskripsi'=>'nullable|string|max:255']);
        $s=Database::connection()->prepare('UPDATE kategori SET nama_kategori=COALESCE(?,nama_kategori),deskripsi=? WHERE id_kategori=?');
        $s->execute([$d['nama_kategori']??null,$d['deskripsi']??null,$id]);
        if(!$this->exists($id))Response::error('Kategori tidak ditemukan.',404);Response::success(null,'Kategori diperbarui');
    }
    public function destroy(array $p): never
    {
        $s=Database::connection()->prepare('DELETE FROM kategori WHERE id_kategori=?');
        try{$s->execute([$this->id($p)]);}catch(\PDOException $e){Response::error('Kategori masih digunakan oleh barang.',409);}
        if(!$s->rowCount())Response::error('Kategori tidak ditemukan.',404);Response::success(null,'Kategori dihapus');
    }
    private function exists(int $id):bool{$s=Database::connection()->prepare('SELECT 1 FROM kategori WHERE id_kategori=?');$s->execute([$id]);return(bool)$s->fetchColumn();}
}
