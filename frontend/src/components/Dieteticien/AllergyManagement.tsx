import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, AlertTriangle, Users, Eye, Loader2 } from 'lucide-react';
import DataTable from '../UI/DataTable';

// Types d'interfaces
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

const AllergyManagement: React.FC = () => {
  const [allergies, setAllergies] = useState<Allergie[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingAllergie, setEditingAllergie] = useState<Allergie | null>(null);
  const [selectedAllergie, setSelectedAllergie] = useState<Allergie | null>(null);
  const [formData, setFormData] = useState<{ NOM_ALLERGIE: string }>({ NOM_ALLERGIE: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Configuration API
  const API_BASE_URL = 'http://127.0.0.1:8000/api';
  const AUTH_TOKEN = '7|H9xp9dy7zpy6xcw8R1PrZeDZy6ufetAKUDoOayPJe7a76025';

  // Fonction pour faire des appels API
  const apiCall = async (url: string, options: RequestInit = {}) => {
    const defaultOptions: RequestInit = {
      headers: {
        'Authorization': `Bearer ${AUTH_TOKEN}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(`${API_BASE_URL}${url}`, defaultOptions);
    
    if (!response.ok) {
      throw new Error(`Erreur HTTP: ${response.status}`);
    }
    
    // Pour les requêtes DELETE, on ne parse pas le JSON s'il n'y a pas de contenu
    if (response.status === 204 || options.method === 'DELETE') {
      return null;
    }
    
    return response.json();
  };

  // Charger les allergies au montage du composant
  useEffect(() => {
    loadAllergies();
  }, []);

  const loadAllergies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiCall('/allergies');
      setAllergies(data.data || []);
    } catch (err) {
      setError('Erreur lors du chargement des allergies');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredAllergies = allergies.filter(allergy =>
    allergy.NOM_ALLERGIE.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddAllergy = () => {
    setEditingAllergie(null);
    setFormData({ NOM_ALLERGIE: '' });
    setShowModal(true);
  };

  const handleEditAllergie = (allergie: Allergie) => {
    setEditingAllergie(allergie);
    setFormData({ NOM_ALLERGIE: allergie.NOM_ALLERGIE });
    setShowModal(true);
  };

  const handleViewDetails = async (allergie: Allergie) => {
    try {
      setLoading(true);
      const detailedAllergie = await apiCall(`/allergies/${allergie.ID_ALLERGIE}`);
      console.log(detailedAllergie);
      setSelectedAllergie(detailedAllergie.data);
      setShowDetailModal(true);
    } catch (err) {
      setError('Erreur lors du chargement des détails');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAllergie = async (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette allergie ?')) {
      try {
        setLoading(true);
        await apiCall(`/allergies/${id}`, { method: 'DELETE' });
        setAllergies(allergies.filter(a => a.ID_ALLERGIE !== id));
      } catch (err) {
        setError('Erreur lors de la suppression de l\'allergie');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async () => {
    if (!formData.NOM_ALLERGIE.trim()) return;
    
    setLoading(true);
    setError(null);

    try {
      if (editingAllergie) {
        const updatedAllergie = await apiCall(`/allergies/${editingAllergie.ID_ALLERGIE}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
        setAllergies(allergies.map(a =>
          a.ID_ALLERGIE === editingAllergie.ID_ALLERGIE ? updatedAllergie : a
        ));
      } else {
        const newAllergie = await apiCall('/allergies', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        setAllergies([...allergies, newAllergie]);
      }
      setShowModal(false);
      setFormData({ NOM_ALLERGIE: '' });
    } catch (err) {
      setError(editingAllergie ? 'Erreur lors de la mise à jour' : 'Erreur lors de la création');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: 'allergie',
      label: 'Allergie',
      render: (allergie: Allergie) => (
        <div className="flex items-center space-x-3 justify-center">
          <div className="p-2 bg-red-100 rounded-lg">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900">{allergie.NOM_ALLERGIE}</div>
            <div className="text-sm text-gray-500">ID: {allergie.ID_ALLERGIE}</div>
          </div>
        </div>
      )
    },
    {
      key: 'patients',
      label: 'Patients Affectés',
      render: (allergie: Allergie) => (
        <div className="flex items-center space-x-2 justify-center">
          <Users className="h-4 w-4 text-gray-400" />
          <span className="font-medium text-gray-900">
            {allergie.patients ? allergie.patients.length : 0}
          </span>
        </div>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (allergie: Allergie) => (
        <div className="flex space-x-2 justify-center">
          <button
            onClick={() => handleViewDetails(allergie)}
            className="text-blue-600 hover:text-blue-800 disabled:opacity-50"
            title="Voir détails"
            disabled={loading}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleEditAllergie(allergie)}
            className="text-green-600 hover:text-green-800 disabled:opacity-50"
            title="Modifier"
            disabled={loading}
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDeleteAllergie(allergie.ID_ALLERGIE)}
            className="text-red-600 hover:text-red-800 disabled:opacity-50"
            title="Supprimer"
            disabled={loading}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  const stats = {
    total: allergies.length,
    totalPatients: allergies.reduce((sum, a) => sum + (a.patients ? a.patients.length : 0), 0)
  };

        {/* Loading indicator global */}
    if(loading) {
      return (
        <div className="flex items-center justify-center h-64" style={{marginTop: '100px'}}>
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          </div>
        </div>
      )
    }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Gestion des Allergies</h1>
        <button
          onClick={handleAddAllergy}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          <span>Nouvelle Allergie</span>
        </button>
      </div>

      {/* Messages d'erreur */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2 text-red-500 hover:text-red-700">
            ✕
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Allergies</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Patients Affectés</p>
              <p className="text-2xl font-bold text-purple-600">{stats.totalPatients}</p>
            </div>
            <Users className="h-8 w-8 text-purple-400" />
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
                placeholder="Rechercher une allergie..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              />
            </div>
            <div className="text-sm text-gray-500">
              {filteredAllergies.length} allergie(s) trouvée(s)
            </div>
          </div>
        </div>

        {filteredAllergies.length > 0 ? (
          <DataTable
            data={filteredAllergies}
            columns={columns}
            keyField="ID_ALLERGIE"
          />
        ) : (
          <div className="p-8 text-center text-gray-500">
            <AlertTriangle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p>Aucune allergie trouvée</p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h2 className="text-xl font-bold mb-4">
              {editingAllergie ? 'Modifier l\'Allergie' : 'Nouvelle Allergie'}
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de l'allergie *
                </label>
                <input
                  type="text"
                  value={formData.NOM_ALLERGIE}
                  onChange={(e) => setFormData({...formData, NOM_ALLERGIE: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                  placeholder="Entrez le nom de l'allergie"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                  disabled={loading}
                >
                  Annuler
                </button>
                <button
                  onClick={handleSubmit}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2 disabled:opacity-50"
                  disabled={loading || !formData.NOM_ALLERGIE.trim()}
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingAllergie ? 'Modifier' : 'Créer'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedAllergie && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">
                Détails - {selectedAllergie.NOM_ALLERGIE}
              </h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Informations générales */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">
                  Informations Générales
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-1 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <span className="text-sm font-medium text-gray-500">Nom: {selectedAllergie.NOM_ALLERGIE}</span>
                  </div>
                </div>
              </div>

              {/* Patients affectés */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">
                  Patients Affectés ({selectedAllergie.patients ? selectedAllergie.patients.length : 0})
                </h3>
                
                {selectedAllergie.patients && selectedAllergie.patients.length > 0 ? (
                  <div className="space-y-3">
                    {selectedAllergie.patients.map((patient) => (
                      <div
                        key={patient.ID_PATIENT}
                        className="p-5 bg-white rounded-2xl shadow-md hover:shadow-lg transition-shadow duration-300"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          {/* Infos principales */}
                          <div>
                            <p className="text-lg font-semibold text-gray-900">
                              {patient.personne.PRENOM}{" "}
                              <span className="uppercase">{patient.personne.NOM}</span>
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              <span className="font-medium text-gray-700">Lit:</span> {patient.ID_LIT}{" "}
                              | <span className="font-medium text-gray-700">Admission:</span>{" "}
                              {new Date(patient.DATE_ADMISSION).toLocaleDateString()}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              {patient.personne.GENRE} • {patient.personne.TELEPHONE}
                            </p>
                          </div>

                          {/* Contact */}
                          <div className="text-sm text-blue-600 font-medium hover:underline cursor-pointer">
                            {patient.personne.EMAIL}
                          </div>
                        </div>
                      </div>

                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                    <p>Aucun patient affecté par cette allergie</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Fermer
              </button>
              <button 
                onClick={() => {
                  setShowDetailModal(false);
                  handleEditAllergie(selectedAllergie);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Modifier
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllergyManagement;