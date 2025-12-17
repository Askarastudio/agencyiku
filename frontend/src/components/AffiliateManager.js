import React, { useState, useEffect } from 'react';
import { 
  getProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct,
  getActiveProducts 
} from '../services/productApi';
import { 
  recordAffiliateSale, 
  getAffiliateSaleStats 
} from '../services/revenueApi';
import { getTalents } from '../services/talentApi';
import './AffiliateManager.css';

const AffiliateManager = () => {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [talents, setTalents] = useState([]);
  const [affiliateStats, setAffiliateStats] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Product form state
  const [productForm, setProductForm] = useState({
    productId: '',
    name: '',
    description: '',
    category: '',
    price: '',
    commissionRate: '',
    supplier: {
      name: '',
      contact: ''
    },
    metadata: {
      sku: '',
      imageUrl: '',
      tags: []
    }
  });

  // Sale form state
  const [saleForm, setSaleForm] = useState({
    talentId: '',
    productId: '',
    saleQuantity: '',
    unitPrice: '',
    views: '',
    clicks: '',
    campaignId: '',
    campaignName: '',
    notes: ''
  });

  // Filters
  const [productFilters, setProductFilters] = useState({
    status: 'active',
    category: '',
    search: ''
  });

  const [saleFilters, setSaleFilters] = useState({
    talentId: '',
    productId: '',
    startDate: '',
    endDate: '',
    limit: 20
  });

  const [editingProduct, setEditingProduct] = useState(null);
  const [showProductForm, setShowProductForm] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchTalents();
    if (activeTab === 'sales') {
      fetchAffiliateStats();
    }
  }, [activeTab]);

  const fetchProducts = async () => {
    try {
      const response = await getProducts(productFilters);
      setProducts(response.data.products || []);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchTalents = async () => {
    try {
      const response = await getTalents({ status: 'active' });
      setTalents(response.data.talents || []);
    } catch (error) {
      console.error('Error fetching talents:', error);
    }
  };

  const fetchAffiliateStats = async () => {
    try {
      const response = await getAffiliateSaleStats(saleFilters);
      setAffiliateStats(response.data.stats || []);
    } catch (error) {
      console.error('Error fetching affiliate stats:', error);
    }
  };

  const handleProductFormChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setProductForm(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setProductForm(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSaleFormChange = (e) => {
    const { name, value } = e.target;
    setSaleForm(prev => ({
      ...prev,
      [name]: value
    }));

    // Auto-populate unit price when product is selected
    if (name === 'productId' && value) {
      const selectedProduct = products.find(p => p.productId === value);
      if (selectedProduct) {
        setSaleForm(prev => ({
          ...prev,
          unitPrice: selectedProduct.price.toString()
        }));
      }
    }
  };

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate form
      if (!productForm.productId || !productForm.name || !productForm.category || 
          !productForm.price || productForm.commissionRate === '') {
        throw new Error('Please fill in all required fields');
      }

      if (parseFloat(productForm.price) <= 0) {
        throw new Error('Price must be greater than 0');
      }

      if (parseFloat(productForm.commissionRate) < 0 || parseFloat(productForm.commissionRate) > 1) {
        throw new Error('Commission rate must be between 0 and 1 (0% to 100%)');
      }

      const productData = {
        ...productForm,
        price: parseFloat(productForm.price),
        commissionRate: parseFloat(productForm.commissionRate)
      };

      if (editingProduct) {
        await updateProduct(editingProduct._id, productData);
        setSuccess('Product updated successfully!');
      } else {
        await createProduct(productData);
        setSuccess('Product created successfully!');
      }

      // Reset form
      resetProductForm();
      fetchProducts();

    } catch (error) {
      setError(error.message || 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  const handleSaleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Validate form
      if (!saleForm.talentId || !saleForm.productId || !saleForm.saleQuantity || !saleForm.unitPrice) {
        throw new Error('Please fill in all required fields');
      }

      if (parseInt(saleForm.saleQuantity) <= 0) {
        throw new Error('Sale quantity must be greater than 0');
      }

      if (parseFloat(saleForm.unitPrice) <= 0) {
        throw new Error('Unit price must be greater than 0');
      }

      const saleData = {
        ...saleForm,
        saleQuantity: parseInt(saleForm.saleQuantity),
        unitPrice: parseFloat(saleForm.unitPrice),
        views: saleForm.views ? parseInt(saleForm.views) : 0,
        clicks: saleForm.clicks ? parseInt(saleForm.clicks) : 0
      };

      await recordAffiliateSale(saleData);
      setSuccess('Affiliate sale recorded successfully!');

      // Reset form
      setSaleForm({
        talentId: '',
        productId: '',
        saleQuantity: '',
        unitPrice: '',
        views: '',
        clicks: '',
        campaignId: '',
        campaignName: '',
        notes: ''
      });

      // Refresh stats if on sales tab
      if (activeTab === 'sales') {
        fetchAffiliateStats();
      }

    } catch (error) {
      setError(error.message || 'Failed to record affiliate sale');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setProductForm({
      productId: product.productId,
      name: product.name,
      description: product.description || '',
      category: product.category,
      price: product.price.toString(),
      commissionRate: product.commissionRate.toString(),
      supplier: {
        name: product.supplier?.name || '',
        contact: product.supplier?.contact || ''
      },
      metadata: {
        sku: product.metadata?.sku || '',
        imageUrl: product.metadata?.imageUrl || '',
        tags: product.metadata?.tags || []
      }
    });
    setShowProductForm(true);
  };

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteProduct(productId);
        setSuccess('Product deleted successfully!');
        fetchProducts();
      } catch (error) {
        setError(error.message || 'Failed to delete product');
      }
    }
  };

  const resetProductForm = () => {
    setProductForm({
      productId: '',
      name: '',
      description: '',
      category: '',
      price: '',
      commissionRate: '',
      supplier: {
        name: '',
        contact: ''
      },
      metadata: {
        sku: '',
        imageUrl: '',
        tags: []
      }
    });
    setEditingProduct(null);
    setShowProductForm(false);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR'
    }).format(amount);
  };

  const formatPercentage = (rate) => {
    return (rate * 100).toFixed(2) + '%';
  };

  return (
    <div className="affiliate-manager">
      <div className="affiliate-manager-header">
        <h2>Affiliate Manager</h2>
        <p>Manage affiliate products and track sales performance</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button 
          className={`tab-button ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
        >
          Products
        </button>
        <button 
          className={`tab-button ${activeTab === 'sales' ? 'active' : ''}`}
          onClick={() => setActiveTab('sales')}
        >
          Sales Tracking
        </button>
      </div>

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="products-tab">
          <div className="products-header">
            <h3>Product Management</h3>
            <button 
              className="btn btn-primary"
              onClick={() => setShowProductForm(true)}
            >
              Add New Product
            </button>
          </div>

          {/* Product Form Modal */}
          {showProductForm && (
            <div className="modal-overlay">
              <div className="modal-content">
                <div className="modal-header">
                  <h4>{editingProduct ? 'Edit Product' : 'Add New Product'}</h4>
                  <button 
                    className="modal-close"
                    onClick={resetProductForm}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleProductSubmit} className="product-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="productId">Product ID *</label>
                      <input
                        type="text"
                        id="productId"
                        name="productId"
                        value={productForm.productId}
                        onChange={handleProductFormChange}
                        disabled={editingProduct}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="name">Product Name *</label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={productForm.name}
                        onChange={handleProductFormChange}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="category">Category *</label>
                      <input
                        type="text"
                        id="category"
                        name="category"
                        value={productForm.category}
                        onChange={handleProductFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="price">Price (IDR) *</label>
                      <input
                        type="number"
                        id="price"
                        name="price"
                        value={productForm.price}
                        onChange={handleProductFormChange}
                        min="0"
                        step="0.01"
                        required
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="commissionRate">Commission Rate (0-1) *</label>
                      <input
                        type="number"
                        id="commissionRate"
                        name="commissionRate"
                        value={productForm.commissionRate}
                        onChange={handleProductFormChange}
                        min="0"
                        max="1"
                        step="0.01"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="sku">SKU</label>
                      <input
                        type="text"
                        id="sku"
                        name="metadata.sku"
                        value={productForm.metadata.sku}
                        onChange={handleProductFormChange}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="description">Description</label>
                    <textarea
                      id="description"
                      name="description"
                      value={productForm.description}
                      onChange={handleProductFormChange}
                      rows="3"
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="supplierName">Supplier Name</label>
                      <input
                        type="text"
                        id="supplierName"
                        name="supplier.name"
                        value={productForm.supplier.name}
                        onChange={handleProductFormChange}
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="supplierContact">Supplier Contact</label>
                      <input
                        type="text"
                        id="supplierContact"
                        name="supplier.contact"
                        value={productForm.supplier.contact}
                        onChange={handleProductFormChange}
                      />
                    </div>
                  </div>

                  <div className="form-actions">
                    <button type="button" onClick={resetProductForm} className="btn btn-secondary">
                      Cancel
                    </button>
                    <button type="submit" disabled={loading} className="btn btn-primary">
                      {loading ? 'Saving...' : (editingProduct ? 'Update Product' : 'Create Product')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Products List */}
          <div className="products-list">
            <table className="products-table">
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Commission</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length > 0 ? (
                  products.map(product => (
                    <tr key={product._id}>
                      <td>{product.productId}</td>
                      <td>{product.name}</td>
                      <td>{product.category}</td>
                      <td>{formatCurrency(product.price)}</td>
                      <td>{formatPercentage(product.commissionRate)}</td>
                      <td>
                        <span className={`status-badge status-${product.status}`}>
                          {product.status}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button 
                            onClick={() => handleEditProduct(product)}
                            className="btn btn-sm btn-secondary"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteProduct(product._id)}
                            className="btn btn-sm btn-danger"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="no-data">
                      No products found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sales Tab */}
      {activeTab === 'sales' && (
        <div className="sales-tab">
          <div className="sales-content">
            {/* Sale Recording Form */}
            <div className="sale-form-section">
              <h3>Record Affiliate Sale</h3>
              <form onSubmit={handleSaleSubmit} className="sale-form">
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="saleTalentId">Talent *</label>
                    <select
                      id="saleTalentId"
                      name="talentId"
                      value={saleForm.talentId}
                      onChange={handleSaleFormChange}
                      required
                    >
                      <option value="">Select Talent</option>
                      {talents.map(talent => (
                        <option key={talent._id} value={talent._id}>
                          {talent.name} ({talent.type})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="saleProductId">Product *</label>
                    <select
                      id="saleProductId"
                      name="productId"
                      value={saleForm.productId}
                      onChange={handleSaleFormChange}
                      required
                    >
                      <option value="">Select Product</option>
                      {products.filter(p => p.status === 'active').map(product => (
                        <option key={product._id} value={product.productId}>
                          {product.name} - {formatCurrency(product.price)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="saleQuantity">Quantity *</label>
                    <input
                      type="number"
                      id="saleQuantity"
                      name="saleQuantity"
                      value={saleForm.saleQuantity}
                      onChange={handleSaleFormChange}
                      min="1"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="unitPrice">Unit Price (IDR) *</label>
                    <input
                      type="number"
                      id="unitPrice"
                      name="unitPrice"
                      value={saleForm.unitPrice}
                      onChange={handleSaleFormChange}
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="views">Views</label>
                    <input
                      type="number"
                      id="views"
                      name="views"
                      value={saleForm.views}
                      onChange={handleSaleFormChange}
                      min="0"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="clicks">Clicks</label>
                    <input
                      type="number"
                      id="clicks"
                      name="clicks"
                      value={saleForm.clicks}
                      onChange={handleSaleFormChange}
                      min="0"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="campaignId">Campaign ID</label>
                    <input
                      type="text"
                      id="campaignId"
                      name="campaignId"
                      value={saleForm.campaignId}
                      onChange={handleSaleFormChange}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="campaignName">Campaign Name</label>
                    <input
                      type="text"
                      id="campaignName"
                      name="campaignName"
                      value={saleForm.campaignName}
                      onChange={handleSaleFormChange}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="saleNotes">Notes</label>
                  <textarea
                    id="saleNotes"
                    name="notes"
                    value={saleForm.notes}
                    onChange={handleSaleFormChange}
                    rows="3"
                  />
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? 'Recording...' : 'Record Sale'}
                </button>
              </form>
            </div>

            {/* Sales Statistics */}
            <div className="sales-stats-section">
              <h3>Sales Statistics</h3>
              <div className="stats-table-container">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Talent</th>
                      <th>Total Sales</th>
                      <th>Revenue</th>
                      <th>Commission</th>
                      <th>Conversion Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {affiliateStats.length > 0 ? (
                      affiliateStats.map((stat, index) => (
                        <tr key={index}>
                          <td>{stat._id.productId}</td>
                          <td>{stat.talent.name}</td>
                          <td>{stat.totalSales}</td>
                          <td>{formatCurrency(stat.totalRevenue)}</td>
                          <td>{formatCurrency(stat.totalCommission)}</td>
                          <td>{formatPercentage(stat.conversionRate)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="no-data">
                          No sales data found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AffiliateManager;