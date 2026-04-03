"use client";

import { useState, useEffect } from 'react';
import { Truck, Search, Plus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/utils/supabase';

export default function PurchasesPage() {
  const { role } = useAuth();
  const [purchases, setPurchases] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  
  const [employees, setEmployees] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);

  const [showAdd, setShowAdd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newPurchase, setNewPurchase] = useState({ 
    purchase_date: '', 
    purchase_price: '', 
    supplier_id: '', 
    employee_id: '', 
    medicine_id: '', 
    quantity: '' 
  });

  useEffect(() => {
    async function fetchData() {
      // Fetch all required lookup tables and main purchase data from Supabase
      const [purRes, empRes, supRes, medRes] = await Promise.all([
        supabase.from('purchase').select('*').order('purchase_date', { ascending: false }),
        supabase.from('employee').select('*'),
        supabase.from('supplier').select('*'),
        supabase.from('medicine').select('*')
      ]);

      if (purRes.data) setPurchases(purRes.data);
      if (empRes.data) setEmployees(empRes.data);
      if (supRes.data) setSuppliers(supRes.data);
      if (medRes.data) setMedicines(medRes.data);

      setNewPurchase(prev => ({ ...prev, purchase_date: new Date().toISOString().split('T')[0] }));
      setIsLoaded(true);
    }
    
    fetchData();
  }, []);

  const handleAdd = async () => {
    if (newPurchase.purchase_price && newPurchase.supplier_id && newPurchase.employee_id && newPurchase.medicine_id && newPurchase.quantity) {
      setIsSubmitting(true);
      
      const purchaseData = {
        purchase_date: newPurchase.purchase_date,
        purchase_price: parseFloat(newPurchase.purchase_price),
        supplier_id: parseInt(newPurchase.supplier_id),
        employee_id: parseInt(newPurchase.employee_id),
        medicine_id: parseInt(newPurchase.medicine_id),
        quantity: parseInt(newPurchase.quantity)
      };
      
      // Insert to Supabase PURCHASE
      const { data, error } = await supabase.from('purchase').insert([purchaseData]).select('*');
      
      if (error) {
         console.error(error);
         alert("Error adding purchase to database: " + error.message);
         setIsSubmitting(false);
         return;
      }
      
      // Update medicine inventory stock explicitly
      const targetMed = medicines.find(m => m.medicine_id === purchaseData.medicine_id);
      if (targetMed) {
        const newQty = (targetMed.available_quantity || 0) + purchaseData.quantity;
        const { error: medError } = await supabase.from('medicine')
           .update({ available_quantity: newQty })
           .eq('medicine_id', purchaseData.medicine_id);
           
        if (!medError) {
           setMedicines(medicines.map(m => m.medicine_id === purchaseData.medicine_id ? { ...m, available_quantity: newQty } : m));
        }
      }

      setPurchases([data[0], ...purchases]);
      setShowAdd(false);
      setNewPurchase({ purchase_date: new Date().toISOString().split('T')[0], purchase_price: '', supplier_id: '', employee_id: '', medicine_id: '', quantity: '' });
      setIsSubmitting(false);
      
      alert("Purchase recorded in Database and Medicine stock updated!");
    } else {
      alert("Please fill all relationship fields (Medicine, Supplier, Employee, Price, Quantity).");
    }
  };

  if (!isLoaded) return null;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1>Purchase History</h1>
          <p style={{ color: '#666' }}>Review supplier restock purchases directly from Database.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)} disabled={isSubmitting}>
          <Plus size={18} /> {showAdd ? 'Cancel' : 'Add Purchase'}
        </button>
      </div>
      
      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ minWidth: '800px' }}>
          <thead>
            <tr>
              <th>Purchase ID</th>
              <th>Date</th>
              <th>Medicine</th>
              <th>Qty</th>
              <th>Total Price</th>
              <th>Supplier</th>
              <th>Authorized By (Emp)</th>
              {showAdd && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {showAdd && (
              <tr style={{ backgroundColor: 'rgba(77, 191, 160, 0.1)' }}>
                <td><span style={{ fontSize: '12px', color: '#888' }}>DB Auto</span></td>
                <td><input type="date" value={newPurchase.purchase_date} onChange={e => setNewPurchase({...newPurchase, purchase_date: e.target.value})} style={{ width: '110px' }} /></td>
                <td>
                  <select value={newPurchase.medicine_id} onChange={e => setNewPurchase({...newPurchase, medicine_id: e.target.value})} style={{ padding: '6px', width: '130px' }}>
                    <option value="">-- Select --</option>
                    {medicines.map(m => <option key={m.medicine_id} value={m.medicine_id}>{m.name}</option>)}
                  </select>
                </td>
                <td><input type="number" placeholder="Qty" value={newPurchase.quantity} onChange={e => setNewPurchase({...newPurchase, quantity: e.target.value})} style={{ width: '70px' }} /></td>
                <td><input type="number" step="0.01" placeholder="₹ Price" value={newPurchase.purchase_price} onChange={e => setNewPurchase({...newPurchase, purchase_price: e.target.value})} style={{ width: '90px' }} /></td>
                <td>
                  <select value={newPurchase.supplier_id} onChange={e => setNewPurchase({...newPurchase, supplier_id: e.target.value})} style={{ padding: '6px', width: '130px' }}>
                    <option value="">-- Select --</option>
                    {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>)}
                  </select>
                </td>
                <td>
                  <select value={newPurchase.employee_id} onChange={e => setNewPurchase({...newPurchase, employee_id: e.target.value})} style={{ padding: '6px', width: '130px' }}>
                    <option value="">-- Select --</option>
                    {employees.map(e => <option key={e.employee_id} value={e.employee_id}>{e.fname} {e.lname}</option>)}
                  </select>
                </td>
                <td>
                  <button className="btn btn-success" onClick={handleAdd} disabled={isSubmitting} style={{ padding: '6px 12px', fontSize: '12px' }}>{isSubmitting ? 'Saving...' : 'Save Data'}</button>
                </td>
              </tr>
            )}
            
            {purchases.map(p => {
               const med = medicines.find(m => m.medicine_id === p.medicine_id);
               const supp = suppliers.find(s => s.supplier_id === p.supplier_id);
               const emp = employees.find(e => e.employee_id === p.employee_id);
               
               return (
                 <tr key={p.purchase_id}>
                   <td style={{ fontWeight: 600, color: 'var(--color-primary)' }}>PUR-{p.purchase_id}</td>
                   <td>{p.purchase_date}</td>
                   <td style={{ fontWeight: 500 }}>{med ? med.name : `MED-${p.medicine_id}`}</td>
                   <td>{p.quantity || '-'}</td>
                   <td style={{ fontWeight: 600 }}>₹{parseFloat(p.purchase_price).toFixed(2)}</td>
                   <td>{supp ? supp.name : `SUPP-${p.supplier_id}`}</td>
                   <td>{emp ? `${emp.fname} ${emp.lname}` : `EMP-${p.employee_id}`}</td>
                   {showAdd && <td></td>}
                 </tr>
               );
            })}
            
            {purchases.length === 0 && !showAdd && (
              <tr>
                <td colSpan="7" className="text-center" style={{ padding: '2rem', color: '#888' }}>
                  No purchases found in Database.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
