import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, UtensilsCrossed, Star, AlertTriangle } from 'lucide-react';
import DataTable from '../UI/DataTable';

interface Plat {
  ID_PLAT: string;
  NOM_PLAT: string;
  DESCRIPTION: string;
  ingredients: Ingredient[];
}

interface Allergie {
  ID_ALLERGIE: string;
  NOM_ALLERGIE: string;
}

interface Ingredient {
  ID_INGREDIENT: string;
  NOM_INGREDIENT: string;
  TYPE_INGREDIENT?: string;
  allergies: Allergie[];
  plats: Plat[];
}

interface CreatePlatRequest {
  NOM_PLAT: string;
  DESCRIPTION: string;
  INGREDIENTS: string[];
}

interface UpdatePlatRequest {
  NOM_PLAT?: string;
  DESCRIPTION?: string;
  INGREDIENTS?: string[];
}

const DishManagement: React.FC = () => {
  const [dishes, setDishes] = useState<Plat[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingDish, setEditingDish] = useState<Plat | null>(null);
  const [formData, setFormData] = useState<{
    NOM_PLAT: string;
    DESCRIPTION: string;
    INGREDIENTS: string[];
  }>({
    NOM_PLAT: '',
    DESCRIPTION: '',
    INGREDIENTS: []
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

  const fetchDishes = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest('/plats');
      setDishes(data.data || data);
    } catch (err) {
      setError(`Erreur lors du chargement des plats: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchIngredients = async () => {
    try {
      const data = await apiRequest('/ingredients');
      setIngredients(data.data || data);
    } catch (err) {
      console.error('Erreur lors du chargement des ingrédients:', err);
    }
  };

  const createDish = async (dishData: CreatePlatRequest) => {
    try {
      const data = await apiRequest('/plats', {
        method: 'POST',
        body: JSON.stringify(dishData),
      });
      await fetchDishes();
      return data;
    } catch (err) {
      throw new Error(`Erreur lors de la création: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  const updateDish = async (id: string, dishData: UpdatePlatRequest) => {
    try {
      const data = await apiRequest(`/plats/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dishData),
      });
      await fetchDishes();
      return data;
    } catch (err) {
      throw new Error(`Erreur lors de la modification: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  const deleteDish = async (id: string) => {
    try {
      await apiRequest(`/plats/${id}`, {
        method: 'DELETE',
      });
      await fetchDishes();
    } catch (err) {
      throw new Error(`Erreur lors de la suppression: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    }
  };

  useEffect(() => {
    fetchDishes();
    fetchIngredients();
  }, []);

  const filteredDishes = dishes.filter(dish => {
    const matchesSearch = dish.NOM_PLAT.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         dish.DESCRIPTION.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const handleAddDish = () => {
    setEditingDish(null);
    setFormData({
      NOM_PLAT: '',
      DESCRIPTION: '',
      INGREDIENTS: []
    });
    setShowModal(true);
  };

  const handleEditDish = (dish: Plat) => {
    setEditingDish(dish);
    setFormData({
      NOM_PLAT: dish.NOM_PLAT,
      DESCRIPTION: dish.DESCRIPTION,
      INGREDIENTS: dish.ingredients.map(ingredient => ingredient.ID_INGREDIENT)
    });
    setShowModal(true);
  };

  const handleDeleteDish = async (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce plat ?')) {
      try {
        await deleteDish(id);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Erreur lors de la suppression');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingDish) {
        const updateData: UpdatePlatRequest = {};
        if (formData.NOM_PLAT !== editingDish.NOM_PLAT) {
          updateData.NOM_PLAT = formData.NOM_PLAT;
        }
        if (formData.DESCRIPTION !== editingDish.DESCRIPTION) {
          updateData.DESCRIPTION = formData.DESCRIPTION;
        }
        if (JSON.stringify(formData.INGREDIENTS) !== JSON.stringify(editingDish.ingredients.map(i => i.ID_INGREDIENT))) {
          updateData.INGREDIENTS = formData.INGREDIENTS;
        }
        
        await updateDish(editingDish.ID_PLAT, updateData);
      } else {
        await createDish(formData);
      }
      
      setShowModal(false);
      setFormData({
        NOM_PLAT: '',
        DESCRIPTION: '',
        INGREDIENTS: []
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Erreur lors de l\'opération');
    }
  };

  // Get all unique allergies from ingredients in dishes
  const getAllergiesFromDishes = () => {
    const allergiesSet = new Set<string>();
    if (dishes && Array.isArray(dishes)) {
      dishes.forEach(dish => {
        if (dish && dish.ingredients && Array.isArray(dish.ingredients)) {
          dish.ingredients.forEach(ingredient => {
            if (ingredient && ingredient.allergies && Array.isArray(ingredient.allergies)) {
              ingredient.allergies.forEach(allergie => {
                if (allergie && (allergie.NOM_ALLERGIE || allergie.ID_ALLERGIE)) {
                  allergiesSet.add(allergie.NOM_ALLERGIE || allergie.ID_ALLERGIE);
                }
              });
            }
          });
        }
      });
    }
    return Array.from(allergiesSet);
  };

  const columns = [
    {
      key: 'plat',
      label: 'Plat',
      render: (dish: Plat) => (
        <div className="flex items-center space-x-3" style={{marginLeft: '70px'}}>
          <div className="p-2 bg-orange-100 rounded-lg">
            <UtensilsCrossed className="h-5 w-5 text-orange-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900">{dish.NOM_PLAT}</div>
            <div className="text-sm text-gray-500 max-w-xs truncate">{dish.DESCRIPTION}</div>
          </div>
        </div>
      )
    },
    {
      key: 'ingredients',
      label: 'Ingrédients',
      render: (dish: Plat) => (
        <div className="space-y-1">
          {dish.ingredients && dish.ingredients.length > 0 ? (
            dish.ingredients.slice(0, 3).map((ingredient) => (
              <div key={ingredient.ID_INGREDIENT} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                {ingredient.NOM_INGREDIENT}
                {ingredient.TYPE_INGREDIENT && (
                  <span className="ml-1 text-green-600">({ingredient.TYPE_INGREDIENT})</span>
                )}
              </div>
            ))
          ) : (
            <span className="text-xs text-gray-500">Aucun ingrédient</span>
          )}
          {dish.ingredients && dish.ingredients.length > 3 && (
            <div className="text-xs text-gray-500">
              +{dish.ingredients.length - 3} autres
            </div>
          )}
        </div>
      )
    },
    {
      key: 'allergenes',
      label: 'Allergènes',
      render: (dish: Plat) => {
        const allergies = new Set<string>();
        dish.ingredients?.forEach(ingredient => {
          ingredient.allergies?.forEach(allergie => {
            allergies.add(allergie.NOM_ALLERGIE || allergie.ID_ALLERGIE);
          });
        });
        const allergiesArray = Array.from(allergies);
        
        return (
          <div className="space-y-1">
            {allergiesArray.length > 0 ? (
              allergiesArray.slice(0, allergiesArray.length).map((allergie, index) => (
                <div key={index} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded flex items-center space-x-1">
                  <AlertTriangle className="h-3 w-3" />
                  <span>{allergie}</span>
                </div>
              ))
            ) : (
              <span className="text-xs text-gray-500">Aucun</span>
            )}
            {/* {allergiesArray.length > 2 && (
              <div className="text-xs text-gray-500">
                +{allergiesArray.length - 2} autres
              </div>
            )} */}
          </div>
        );
      }
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (dish: Plat) => (
        <div className="flex space-x-2 justify-center">
          <button
            onClick={() => handleEditDish(dish)}
            className="text-blue-600 hover:text-blue-800"
            title="Modifier"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDeleteDish(dish.ID_PLAT)}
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
    total: dishes.length,
    withIngredients: dishes.filter(d => d.ingredients && d.ingredients.length > 0).length,
    uniqueAllergies: getAllergiesFromDishes().length,
    avgIngredientsPerDish: dishes.length > 0 ? 
      (dishes.reduce((sum, d) => sum + (d.ingredients?.length || 0), 0) / dishes.length).toFixed(1) : '0'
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
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Plats</h1>
        <button
          onClick={handleAddDish}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau Plat</span>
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Plats</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <UtensilsCrossed className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Allergènes uniques</p>
              <p className="text-2xl font-bold text-red-600">{stats.uniqueAllergies}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Moy. ingrédients</p>
              <p className="text-2xl font-bold text-blue-600">{stats.avgIngredientsPerDish}</p>
            </div>
            <Star className="h-8 w-8 text-blue-400" />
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
                placeholder="Rechercher un plat..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              />
            </div>

            <div className="text-sm text-gray-500">
              {filteredDishes.length} plat(s) trouvé(s)
            </div>
          </div>
        </div>

        <DataTable
          data={filteredDishes}
          columns={columns}
          keyField="ID_PLAT"
        />
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {editingDish ? 'Modifier le Plat' : 'Nouveau Plat'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du plat <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.NOM_PLAT}
                  onChange={(e) => setFormData({...formData, NOM_PLAT: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="Ex: Plat du jour"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.DESCRIPTION}
                  onChange={(e) => setFormData({...formData, DESCRIPTION: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                  placeholder="Description du plat"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ingrédients
                </label>
                <div className="space-y-2">
                  <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-2">
                    {ingredients.length > 0 ? (
                      ingredients.map((ingredient) => (
                        <label key={ingredient.ID_INGREDIENT} className="flex items-center space-x-2 py-2 border-b border-gray-100 last:border-b-0">
                          <input
                            type="checkbox"
                            checked={formData.INGREDIENTS.includes(ingredient.ID_INGREDIENT)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData({
                                  ...formData, 
                                  INGREDIENTS: [...formData.INGREDIENTS, ingredient.ID_INGREDIENT]
                                });
                              } else {
                                setFormData({
                                  ...formData, 
                                  INGREDIENTS: formData.INGREDIENTS.filter(id => id !== ingredient.ID_INGREDIENT)
                                });
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="flex-1">
                            <span className="text-sm text-gray-900 font-medium">
                              {ingredient.NOM_INGREDIENT}
                            </span>
                            {ingredient.TYPE_INGREDIENT && (
                              <span className="text-xs text-gray-500 ml-2">
                                ({ingredient.TYPE_INGREDIENT})
                              </span>
                            )}
                            {ingredient.allergies && ingredient.allergies.length > 0 && (
                              <div className="text-xs text-red-600 mt-1">
                                Allergènes: {ingredient.allergies.map(a => a.NOM_ALLERGIE || a.ID_ALLERGIE).join(', ')}
                              </div>
                            )}
                          </div>
                        </label>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 p-2">Aucun ingrédient disponible</p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Sélectionnez les ingrédients qui composent ce plat
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setFormData({
                      NOM_PLAT: '',
                      DESCRIPTION: '',
                      INGREDIENTS: []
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
                  {editingDish ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DishManagement;