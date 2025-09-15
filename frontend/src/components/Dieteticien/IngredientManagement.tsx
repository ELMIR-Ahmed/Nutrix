import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Package, AlertTriangle, Leaf, Droplets } from 'lucide-react';
import DataTable from '../UI/DataTable';

interface Allergie {
  ID_ALLERGIE: string;
  NOM_ALLERGIE: string;
  patients?: Patient[];
}

interface Patient {
  ID_PATIENT: string;
  ID_PERSONNE: string;
  ID_LIT: string;
  DATE_ADMISSION: string;
  personne: {
    ID_PERSONNE: string;
    NOM: string;
    PRENOM: string;
    DATE_NAISSANCE: string;
    GENRE: string;
    TELEPHONE: string;
    EMAIL: string;
  };
  allergies: Allergie[];
}

interface Ingredient {
  ID_INGREDIENT: string;
  NOM_INGREDIENT: string;
  TYPE_INGREDIENT?: string;
  allergies: Allergie[];
}

interface CreateIngredientRequest {
  NOM_INGREDIENT: string;
  TYPE_INGREDIENT?: string;
  ALLERGIES: string[];
}

interface UpdateIngredientRequest {
  NOM_INGREDIENT?: string;
  TYPE_INGREDIENT?: string;
  ALLERGIES?: string[];
}

const IngredientManagement: React.FC = () => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);
  const [formData, setFormData] = useState<{
    NOM_INGREDIENT: string;
    TYPE_INGREDIENT: string;
    ALLERGIES: string[];
  }>({
    NOM_INGREDIENT: '',
    TYPE_INGREDIENT: '',
    ALLERGIES: []
  });

  const API_BASE_URL = 'http://127.0.0.1:8000/api';
  const AUTH_TOKEN = '7|H9xp9dy7zpy6xcw8R1PrZeDZy6ufetAKUDoOayPJe7a76025';

  const apiRequest = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  };

  const fetchIngredients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest('/ingredients');
      setIngredients(data.data);
    } catch (err) {
      setError(`Erreur lors du chargement des ingrédients: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllergies = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest('/allergies');
      setAllergies(data.data);
    } catch (err) {
      setError(`Erreur lors du chargement des allergies: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };
  const [allergies, setAllergies] = useState<Allergie[]>([]);

  useEffect(() => {
    fetchAllergies();
  }, []);

  const createIngredient = async (ingredientData: CreateIngredientRequest) => {
    try {
      const data = await apiRequest('/ingredients', {
        method: 'POST',
        body: JSON.stringify(ingredientData),
      });
      await fetchIngredients(); // Refresh the list
      return data;
    } catch (err) {
      throw new Error(`Erreur lors de la création: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  const updateIngredient = async (id: string, ingredientData: UpdateIngredientRequest) => {
    try {
      const data = await apiRequest(`/ingredients/${id}`, {
        method: 'PUT',
        body: JSON.stringify(ingredientData),
      });
      await fetchIngredients(); // Refresh the list
      return data;
    } catch (err) {
      throw new Error(`Erreur lors de la modification: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  const deleteIngredient = async (id: string) => {
    try {
      await apiRequest(`/ingredients/${id}`, {
        method: 'DELETE',
      });
      await fetchIngredients(); // Refresh the list
    } catch (err) {
      throw new Error(`Erreur lors de la suppression: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  useEffect(() => {
    fetchIngredients();
  }, []);

  const filteredIngredients = ingredients.filter(ingredient => {
    const matchesSearch = ingredient.NOM_INGREDIENT.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (ingredient.TYPE_INGREDIENT && ingredient.TYPE_INGREDIENT.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = !typeFilter || ingredient.TYPE_INGREDIENT === typeFilter;
    
    return matchesSearch && matchesType;
  });

  const handleAddIngredient = () => {
    setEditingIngredient(null);
    setFormData({
      NOM_INGREDIENT: '',
      TYPE_INGREDIENT: '',
      ALLERGIES: []
    });
    setShowModal(true);
  };

  const handleEditIngredient = (ingredient: Ingredient) => {
    setEditingIngredient(ingredient);
    setFormData({
      NOM_INGREDIENT: ingredient.NOM_INGREDIENT,
      TYPE_INGREDIENT: ingredient.TYPE_INGREDIENT || '',
      ALLERGIES: ingredient.allergies.map(allergy => allergy.ID_ALLERGIE)
    });
    setShowModal(true);
  };

  const handleDeleteIngredient = async (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet ingrédient ?')) {
      try {
        await deleteIngredient(id);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Erreur lors de la suppression');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingIngredient) {
        const updateData: UpdateIngredientRequest = {};
        if (formData.NOM_INGREDIENT !== editingIngredient.NOM_INGREDIENT) {
          updateData.NOM_INGREDIENT = formData.NOM_INGREDIENT;
        }
        if (formData.TYPE_INGREDIENT !== editingIngredient.TYPE_INGREDIENT) {
          updateData.TYPE_INGREDIENT = formData.TYPE_INGREDIENT;
        }
        if (JSON.stringify(formData.ALLERGIES) !== JSON.stringify(editingIngredient.allergies.map(a => a.ID_ALLERGIE))) {
          updateData.ALLERGIES = formData.ALLERGIES;
        }
        
        await updateIngredient(editingIngredient.ID_INGREDIENT, updateData);
      } else {
        await createIngredient(formData);
      }
      
      setShowModal(false);
      setFormData({
        NOM_INGREDIENT: '',
        TYPE_INGREDIENT: '',
        ALLERGIES: []
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de l\'opération');
    }
  };

  const getTypeIcon = (type?: string) => {
    if (!type) return <Package className="h-4 w-4 text-gray-500" />;
    
    switch (type.toLowerCase()) {
      case 'frais': return <Leaf className="h-4 w-4 text-green-500" />;
      case 'surgelé': case 'surgele': return <Package className="h-4 w-4 text-blue-500" />;
      case 'conserve': return <Package className="h-4 w-4 text-orange-500" />;
      case 'sec': return <Package className="h-4 w-4 text-brown-500" />;
      case 'liquide': case 'boisson': return <Droplets className="h-4 w-4 text-blue-500" />;
      case 'patte': case 'pâte': return <Package className="h-4 w-4 text-yellow-500" />;
      default: return <Package className="h-4 w-4 text-gray-500" />;
    }
  };

  const getTypeColor = (type?: string) => {
    if (!type) return 'bg-gray-100 text-gray-800';
    
    switch (type.toLowerCase()) {
      case 'frais': return 'bg-green-100 text-green-800';
      case 'surgelé': case 'surgele': return 'bg-blue-100 text-blue-800';
      case 'conserve': return 'bg-orange-100 text-orange-800';
      case 'sec': return 'bg-yellow-100 text-yellow-800';
      case 'liquide': case 'boisson': return 'bg-blue-100 text-blue-800';
      case 'patte': case 'pâte': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get unique types for filter
  const uniqueTypes = Array.from(new Set(ingredients.map(i => i.TYPE_INGREDIENT).filter(Boolean)));

  const columns = [
    {
      key: 'ingredient',
      label: 'Ingrédient',
      render: (ingredient: Ingredient) => (
        <div className="flex items-center space-x-3"  style={{marginLeft:"50px"}}>
          <div className="p-2 bg-green-100 rounded-lg">
            <Package className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900">{ingredient.NOM_INGREDIENT}</div>
          </div>
        </div>
      )
    },
    {
      key: 'type',
      label: 'Type',
      render: (ingredient: Ingredient) => (
        <div>
          {ingredient.TYPE_INGREDIENT ? (
            <div>
              <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getTypeColor(ingredient.TYPE_INGREDIENT)}`}>
                {ingredient.TYPE_INGREDIENT}
              </span>
              <div className="flex items-center space-x-1 mt-1 justify-center">
                {getTypeIcon(ingredient.TYPE_INGREDIENT)}
                <span className="text-xs text-gray-500">{ingredient.TYPE_INGREDIENT}</span>
              </div>
            </div>
          ) : (
            <span className="text-xs text-gray-500">Non spécifié</span>
          )}
        </div>
      )
    },
    {
      key: 'allergenes',
      label: 'Allergènes',
      render: (ingredient: Ingredient) => (
        <div className="space-y-1">
          {ingredient.allergies && ingredient.allergies.length > 0 ? (
            ingredient.allergies.slice(0, 2).map((allergie) => (
              <div key={allergie.ID_ALLERGIE} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded flex items-center space-x-1">
                <AlertTriangle className="h-3 w-3" />
                <span>{allergie.NOM_ALLERGIE || `ID: ${allergie.ID_ALLERGIE}`}</span>
              </div>
            ))
          ) : (
            <span className="text-xs text-gray-500">Aucun</span>
          )}
          {ingredient.allergies && ingredient.allergies.length > 2 && (
            <div className="text-xs text-gray-500">
              +{ingredient.allergies.length - 2} autres
            </div>
          )}
        </div>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (ingredient: Ingredient) => (
        <div className="flex space-x-2 justify-center">
          <button
            onClick={() => handleEditIngredient(ingredient)}
            className="text-blue-600 hover:text-blue-800"
            title="Modifier"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDeleteIngredient(ingredient.ID_INGREDIENT)}
            className="text-red-600 hover:text-red-800"
            title="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  const stats = {
    total: ingredients.length,
    withAllergies: ingredients.filter(i => i.allergies && i.allergies.length > 0).length,
    withType: ingredients.filter(i => i.TYPE_INGREDIENT).length,
    withoutType: ingredients.filter(i => !i.TYPE_INGREDIENT).length
  };

  if (loading) {
    return (
        <div className="flex items-center justify-center h-64" style={{marginTop: '100px'}}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          </div>
        </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Ingrédients</h1>
        <button
          onClick={handleAddIngredient}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Nouvel Ingrédient</span>
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <Package className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avec allergènes</p>
              <p className="text-2xl font-bold text-red-600">{stats.withAllergies}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avec type</p>
              <p className="text-2xl font-bold text-green-600">{stats.withType}</p>
            </div>
            <Package className="h-8 w-8 text-green-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Sans type</p>
              <p className="text-2xl font-bold text-orange-600">{stats.withoutType}</p>
            </div>
            <Package className="h-8 w-8 text-orange-400" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center space-y-4 sm:space-y-0 sm:space-x-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Rechercher un ingrédient..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tous les types</option>
              {uniqueTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>

            <div className="text-sm text-gray-500">
              {filteredIngredients.length} ingrédient(s) trouvé(s)
            </div>
          </div>
        </div>

        <DataTable
          data={filteredIngredients}
          columns={columns}
          keyField="ID_INGREDIENT"
        />
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingIngredient ? 'Modifier l\'Ingrédient' : 'Nouvel Ingrédient'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de l'ingrédient <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.NOM_INGREDIENT}
                  onChange={(e) => setFormData({...formData, NOM_INGREDIENT: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="Ex: pain farine"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type d'ingrédient
                </label>
                <input
                  type="text"
                  value={formData.TYPE_INGREDIENT}
                  onChange={(e) => setFormData({...formData, TYPE_INGREDIENT: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: patte, boisson, frais, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Allergènes
                </label>
                <div className="space-y-2">
                  <div className="max-h-32 overflow-y-auto border border-gray-300 rounded-lg p-2">
                    {allergies.length > 0 ? (
                      allergies.map((allergie) => (
                        <label key={allergie.ID_ALLERGIE} className="flex items-center space-x-2 py-1">
                          <input
                            type="checkbox"
                            checked={formData.ALLERGIES.includes(allergie.ID_ALLERGIE)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData, 
                                  ALLERGIES: [...formData.ALLERGIES, allergie.ID_ALLERGIE]
                                });
                              } else {
                                setFormData({
                                  ...formData, 
                                  ALLERGIES: formData.ALLERGIES.filter(id => id !== allergie.ID_ALLERGIE)
                                });
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">
                            {allergie.NOM_ALLERGIE || `ID: ${allergie.ID_ALLERGIE}`}
                          </span>
                        </label>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500">Aucune allergie disponible</p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Sélectionnez les allergènes associés à cet ingrédient
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setFormData({
                      NOM_INGREDIENT: '',
                      TYPE_INGREDIENT: '',
                      ALLERGIES: []
                    });
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingIngredient ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default IngredientManagement;