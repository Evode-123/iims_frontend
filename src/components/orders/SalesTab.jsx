import React, { useState } from 'react';
import CreateSale from '../sales/CreateSale';
import AllSales from '../sales/AllSales';

const SalesTab = ({ onRefresh, showCreateSale, setShowCreateSale }) => {

  const handleSaleCreated = () => {
    setShowCreateSale(false);
    onRefresh();
  };

  if (showCreateSale) {
    return (
      <CreateSale 
        onSaleCreated={handleSaleCreated}
        onCancel={() => setShowCreateSale(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* All Sales Content */}
      <AllSales />
    </div>
  );
};

export default SalesTab;