import React, { useState, useEffect } from 'react';
import { Search, UserCheck, MapPin, AlertTriangle, Heart, Eye, Utensils, Check, Edit, X, Save, Star } from 'lucide-react';
import DataTable from '../UI/DataTable';

interface Service {
  ID_SERVICE: string;
  NOM_SERVICE: string;
  DESCRIPTION: string;
  salles: Salle[];
  menu_standard: Menu_Standard[];
}

interface Dieteticien {
  ID_DIETETICIEN: string;
  ID_UTILISATEUR: string;
  NUM_LICENCE: string;
}

interface Salle {
  ID_SALLE: string;
  ID_SERVICE: string;
  NOM_SALLE: string;
  service: Service;
  lits: Lit[];
}

interface Lit {
  ID_LIT: string;
  ID_SALLE: string;
  NUM_LIT: string;
  salle: Salle;
}

interface Allergies {
  ID_ALLERGIE: string;
  NOM_ALLERGIE: string;
}

interface Pathologie {
  ID_PATHOLOGIE: string;
  NOM_PATHOLOGIE: string;
}

interface Personne {
  ID_PERSONNE: string;
  NOM: string;
  PRENOM: string;
  DATE_NAISSANCE: string;
  GENRE: string;
  TELEPHONE: string;
  EMAIL: string;
}

interface Patient {
  ID_PATIENT: string;
  ID_PERSONNE: string;
  ID_LIT: string;
  DATE_ADMISSION: string;
  personne: Personne;
  lit: Lit;
  allergies: Allergies[];
  pathologies: Pathologie[];
  menu_specialise: Menu_Personnalise[];
}

interface Menu {
  ID_MENU: string;
  ID_DIETETICIEN: string;
  DATE_CREATION: string;
  DATE_DEBUT: string;
  DATE_FIN: string;
  dieteticien: Dieteticien;
  repas: Repas[];
}

interface Repas {
  ID_REPAS: string;
  NOM_REPAS: string;
  HORAIRE: string;
  plats: Plat[];
}

interface Ingredient {
  ID_INGREDIENT: string;
  NOM_INGREDIENT: string;
  TYPE_INGREDIENT: string;
  allergies: Allergies[];
}

interface Plat {
  ID_PLAT: string;
  NOM_PLAT: string;
  DESCRIPTION: string;
  ingredients: Ingredient[];
}

interface Menu_Standard {
  ID_MENU_STANDARD: string;
  ID_MENU: string;
  ID_SERVICE: string;
  service: Service;
  menu: Menu;
}

interface Menu_Personnalise {
  ID_MENU_PERSONNALISE: string;
  ID_PATIENT: string;
  ID_MENU: string;
  menu: Menu;
  patient: Patient;
}

// Interface pour traquer les modifications
interface PlatModification {
  originalPlatId: string;
  newPlatId: string;
  originalPlat: Plat;
  newPlat: Plat;
}

interface RepasModification {
  repasId: string;
  platModifications: PlatModification[];
}

const MyPatients: React.FC = () => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRepas, setSelectedRepas] = useState<Repas | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [serviceFilter, setServiceFilter] = useState<string>('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  
  // States pour la modification des plats
  const [showPlatModificationModal, setShowPlatModificationModal] = useState(false);
  const [selectedPlatToModify, setSelectedPlatToModify] = useState<Plat | null>(null);
  const [availablePlats, setAvailablePlats] = useState<Plat[]>([]);
  const [selectedReplacementPlat, setSelectedReplacementPlat] = useState<Plat | null>(null);
  const [loadingPlats, setLoadingPlats] = useState(false);
  const [isCreatingMenu, setIsCreatingMenu] = useState(false);

  // Nouveau state pour traquer toutes les modifications
  const [menuModifications, setMenuModifications] = useState<RepasModification[]>([]);

  const API_BASE_URL = 'http://127.0.0.1:8000/api';
  const AUTH_TOKEN = '7|H9xp9dy7zpy6xcw8R1PrZeDZy6ufetAKUDoOayPJe7a76025';
  
  // ID du diététicien courant
  const CURRENT_DIETETICIEN_ID = '9';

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

  const fetchPatients = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest('/patients');
      const filteredPatients = data.data.filter((patient: Patient) => patient.allergies.length > 0 || patient.pathologies.length > 0);
      setPatients(filteredPatients);
      console.log('Fetched patients:', filteredPatients);
    } catch (err) {
      setError(`Erreur lors du chargement des patients: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePlats = async () => {
    try {
      setLoadingPlats(true);
      const data = await apiRequest('/plats');
      setAvailablePlats(data.data || data);
    } catch (err) {
      console.error('Erreur lors du chargement des plats:', err);
      setError('Erreur lors du chargement des plats disponibles');
    } finally {
      setLoadingPlats(false);
    }
  };

  const getCompatiblePlats = (plats: Plat[], patientAllergies: Allergies[]) => {
    return plats.filter(plat => {
      const { hasDangerousAllergen } = checkPlatAllergens(plat, patientAllergies);
      return !hasDangerousAllergen;
    });
  };

  // Fonction pour vérifier si un plat a été modifié
  const getPlatModification = (repasId: string, platId: string): PlatModification | null => {
    const repasModification = menuModifications.find(rm => rm.repasId === repasId);
    if (!repasModification) return null;
    
    return repasModification.platModifications.find(pm => pm.originalPlatId === platId) || null;
  };

  // Fonction pour obtenir le plat actuel (modifié ou original)
  const getCurrentPlat = (repas: Repas, originalPlat: Plat): Plat => {
    const modification = getPlatModification(repas.ID_REPAS, originalPlat.ID_PLAT);
    return modification ? modification.newPlat : originalPlat;
  };

  // Fonction pour vérifier si il y a des modifications
  const hasModifications = (): boolean => {
    return menuModifications.length > 0 && 
           menuModifications.some(rm => rm.platModifications.length > 0);
  };

  // Fonction pour créer un menu personnalisé complet
  const createPersonalizedMenu = async () => {
    if (!selectedPatient || !hasModifications()) {
      setError('Aucune modification à sauvegarder');
      return false;
    }

    try {
      setIsCreatingMenu(true);
      console.log('Creating personalized menu with modifications:', menuModifications);
      
      const originalMenu = selectedPatient.lit.salle.service.menu_standard[0].menu;
      const createdRepasIds: string[] = [];

      // 1. Créer tous les repas modifiés
      for (const repasModification of menuModifications) {
        if (repasModification.platModifications.length === 0) continue;

        const originalRepas = originalMenu.repas.find(r => r.ID_REPAS === repasModification.repasId);
        if (!originalRepas) continue;

        // Créer les nouveaux plats pour ce repas
        const newPlats = originalRepas.plats.map(plat => {
          const modification = repasModification.platModifications.find(pm => pm.originalPlatId === plat.ID_PLAT);
          return modification ? modification.newPlat.ID_PLAT : plat.ID_PLAT;
        });

        const repasData = {
          NOM_REPAS: originalRepas.NOM_REPAS,
          HORAIRE: originalRepas.HORAIRE,
          PLATS: newPlats
        };

        console.log('Creating repas:', repasData);

        const repasResponse = await apiRequest('/repas', {
          method: 'POST',
          body: JSON.stringify(repasData)
        });

        if (repasResponse.data && repasResponse.data.ID_REPAS) {
          createdRepasIds.push(repasResponse.data.ID_REPAS);
          console.log('Created repas with ID:', repasResponse.data.ID_REPAS);
        }
      }

      if (createdRepasIds.length === 0) {
        throw new Error('Aucun repas créé');
      }

      // 2. Créer le nouveau menu avec les repas créés + les repas non modifiés
      const allRepasIds = [
        ...createdRepasIds,
        ...originalMenu.repas
          .filter(repas => !menuModifications.some(rm => rm.repasId === repas.ID_REPAS))
          .map(repas => repas.ID_REPAS)
      ];

      const newMenuData = {
        ID_DIETETICIEN: CURRENT_DIETETICIEN_ID,
        DATE_CREATION: new Date().toISOString().split('T')[0],
        DATE_DEBUT: originalMenu.DATE_DEBUT,
        DATE_FIN: originalMenu.DATE_FIN,
        REPAS: allRepasIds
      };

      console.log('Creating menu:', newMenuData);

      const menuResponse = await apiRequest('/menus', {
        method: 'POST',
        body: JSON.stringify(newMenuData)
      });

      const newMenuId = menuResponse.data.ID_MENU;
      if (!newMenuId) {
        throw new Error('No menu ID returned from server');
      }

      console.log('Created menu with ID:', newMenuId);

      // 3. Créer le menu personnalisé
      const menuPersonnaliseData = {
        ID_PATIENT: selectedPatient.ID_PATIENT,
        ID_MENU: newMenuId
      };

      console.log('Creating menu personnalise:', menuPersonnaliseData);

      await apiRequest('/menuspeciale', {
        method: 'POST',
        body: JSON.stringify(menuPersonnaliseData)
      });

      console.log('Menu personnalise created successfully');

      // 4. Réinitialiser les modifications et rafraîchir
      setMenuModifications([]);
      await fetchPatients();
      
      return true;
    } catch (err) {
      console.error('Erreur lors de la création du menu personnalisé:', err);
      setError(`Erreur lors de la création du menu personnalisé: ${err instanceof Error ? err.message : 'Erreur inconnue'}`);
      return false;
    } finally {
      setIsCreatingMenu(false);
    }
  };

  const handleModifyPlat = async (plat: Plat) => {
    setSelectedPlatToModify(plat);
    setShowPlatModificationModal(true);
    setShowMenuModal(false);
    await fetchAvailablePlats();
  };

  const handleSaveModification = async () => {
    if (!selectedReplacementPlat || !selectedPlatToModify || !selectedPatient || !selectedRepas) {
      return;
    }

    // Ajouter/mettre à jour la modification
    setMenuModifications(prev => {
      const newModifications = [...prev];
      
      // Chercher si le repas existe déjà dans les modifications
      let repasModificationIndex = newModifications.findIndex(rm => rm.repasId === selectedRepas.ID_REPAS);
      
      if (repasModificationIndex === -1) {
        // Créer une nouvelle entrée pour ce repas
        newModifications.push({
          repasId: selectedRepas.ID_REPAS,
          platModifications: [{
            originalPlatId: selectedPlatToModify.ID_PLAT,
            newPlatId: selectedReplacementPlat.ID_PLAT,
            originalPlat: selectedPlatToModify,
            newPlat: selectedReplacementPlat
          }]
        });
      } else {
        // Mettre à jour les modifications du repas existant
        const repasModification = newModifications[repasModificationIndex];
        const platModificationIndex = repasModification.platModifications.findIndex(
          pm => pm.originalPlatId === selectedPlatToModify.ID_PLAT
        );
        
        if (platModificationIndex === -1) {
          // Ajouter une nouvelle modification de plat
          repasModification.platModifications.push({
            originalPlatId: selectedPlatToModify.ID_PLAT,
            newPlatId: selectedReplacementPlat.ID_PLAT,
            originalPlat: selectedPlatToModify,
            newPlat: selectedReplacementPlat
          });
        } else {
          // Remplacer la modification existante
          repasModification.platModifications[platModificationIndex] = {
            originalPlatId: selectedPlatToModify.ID_PLAT,
            newPlatId: selectedReplacementPlat.ID_PLAT,
            originalPlat: selectedPlatToModify,
            newPlat: selectedReplacementPlat
          };
        }
      }
      
      return newModifications;
    });

    // Fermer le modal de modification et revenir au menu
    setShowPlatModificationModal(false);
    setSelectedPlatToModify(null);
    setSelectedReplacementPlat(null);
    setShowMenuModal(true);
    setSelectedRepas(null);
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  // Réinitialiser les modifications quand on change de patient
  useEffect(() => {
    if (selectedPatient) {
      setMenuModifications([]);
    }
  }, [selectedPatient]);

  const filteredPatients = patients.filter(patient => {
    if (!patient || !patient.personne) return false;
    
    const matchesSearch = 
      patient.personne.NOM?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.personne.PRENOM?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (patient.lit?.salle?.service?.NOM_SERVICE && 
       patient.lit.salle.service.NOM_SERVICE.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesService = !serviceFilter || 
      (patient.lit?.salle?.service?.NOM_SERVICE === serviceFilter);
    
    return matchesSearch && matchesService;
  });

  const handleViewDetails = (patient: Patient) => {
    setSelectedPatient(patient);
    setShowDetailModal(true);
  };

  const handleShowMenu = (patient: Patient) => {
    setSelectedPatient(patient);
    setShowMenuModal(true);
  };

  const services = Array.from(
    new Set(
      patients
        .filter(p => p.lit?.salle?.service?.NOM_SERVICE)
        .map(p => p.lit.salle.service.NOM_SERVICE)
    )
  );

  const calculateAge = (birthDate: string) => {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    
    return age;
  };

  const checkPlatAllergens = (plat: Plat, patientAllergies: Allergies[]) => {
    if (!plat.ingredients || !patientAllergies || patientAllergies.length === 0) {
      return { hasDangerousAllergen: false, dangerousAllergens: [] };
    }

    const dangerousAllergens: string[] = [];
    
    plat.ingredients.forEach((ingredient) => {
      if (ingredient.allergies) {
        ingredient.allergies.forEach((allergie) => {
          const patientHasThisAllergy = patientAllergies.some(
            patientAllergy => patientAllergy.ID_ALLERGIE === allergie.ID_ALLERGIE
          );
          
          if (patientHasThisAllergy && !dangerousAllergens.includes(allergie.NOM_ALLERGIE)) {
            dangerousAllergens.push(allergie.NOM_ALLERGIE);
          }
        });
      }
    });

    return {
      hasDangerousAllergen: dangerousAllergens.length > 0,
      dangerousAllergens
    };
  };

  const columns = [
    {
      key: 'patient',
      label: 'Patient',
      render: (patient: Patient) => (
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-full">
            <UserCheck className="h-4 w-4 text-blue-600" />
          </div>
          <div>
            <div className="font-medium text-gray-900">
              {patient.personne?.PRENOM} {patient.personne?.NOM}
            </div>
            <div className="text-sm text-gray-500">
              {patient.personne?.DATE_NAISSANCE ? calculateAge(patient.personne.DATE_NAISSANCE) : 'N/A'} ans • 
              {patient.personne?.GENRE === 'M' ? ' Homme' : patient.personne?.GENRE === 'F' ? ' Femme' : ' N/A'}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'localisation',
      label: 'Localisation',
      render: (patient: Patient) => (
        <div className="flex items-center space-x-1">
          <MapPin className="h-4 w-4 text-gray-400" />
          <div>
            <div className="text-sm font-medium">
              {patient.lit?.salle?.service?.NOM_SERVICE || 'N/A'}
            </div>
            <div className="text-xs text-gray-500">
              Salle {patient.lit?.salle?.NOM_SALLE || 'N/A'} - Lit {patient.lit?.NUM_LIT || 'N/A'}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'restrictions',
      label: 'Restrictions',
      render: (patient: Patient) => (
        <div className="space-y-1">
          {patient.pathologies && patient.pathologies.length > 0 && (
            <div className="flex items-center space-x-1">
              <Heart className="h-3 w-3 text-blue-500" />
              <span className="text-xs text-blue-600">
                {patient.pathologies[0].NOM_PATHOLOGIE}
                {patient.pathologies.length > 1 && ` +${patient.pathologies.length - 1}`}
              </span>
            </div>
          )}
          {patient.allergies && patient.allergies.length > 0 && (
            <div className="flex items-center space-x-1">
              <AlertTriangle className="h-3 w-3 text-red-500" />
              <span className="text-xs text-red-600">
                {patient.allergies[0].NOM_ALLERGIE}
                {patient.allergies.length > 1 && ` +${patient.allergies.length - 1}`}
              </span>
            </div>
          )}
          {(!patient.pathologies || patient.pathologies.length === 0) && 
           (!patient.allergies || patient.allergies.length === 0) && (
            <span className="text-xs text-gray-500">Aucune restriction</span>
          )}
        </div>
      )
    },
    {
      key: 'menu',
      label: 'Menu',
      render: (patient: Patient) => (
        <div className="text-center">
            <button
              onClick={() => handleShowMenu(patient)}
              className={patient.menu_specialise.length > 0 ? "text-green-600 hover:text-green-800 shadow shadow-green-200 rounded p-1" : "text-red-600 hover:text-red-800 shadow shadow-red-200 rounded p-1"}
              title="Voir menu"
            >
              <Utensils className="h-4 w-4" />
            </button>
        </div>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (patient: Patient) => (
        <div className="flex space-x-2 justify-center">
          <button
            onClick={() => handleViewDetails(patient)}
            className="text-blue-600 hover:text-blue-800"
            title="Voir détails"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      )
    }
  ];

  const stats = {
    total: patients.length,
    evaluation: patients.filter(p => p.menu_specialise.length === 0).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Chargement des patients...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Mes Patients</h1>
        <div className="text-sm text-gray-500">
          {patients.length} patients assignés
        </div>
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <UserCheck className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">À Évaluer</p>
              <p className="text-2xl font-bold text-red-600">{stats.evaluation}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-400" />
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
                placeholder="Rechercher un patient..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
              />
            </div>
            
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Tous les services</option>
              {services.map(service => (
                <option key={service} value={service}>{service}</option>
              ))}
            </select>

            <div className="text-sm text-gray-500">
              {filteredPatients.length} patient(s) trouvé(s)
            </div>
          </div>
        </div>

        <DataTable
          data={filteredPatients}
          columns={columns}
          keyField="ID_PATIENT"
        />
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedPatient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">
                Détails - {selectedPatient.personne?.PRENOM} {selectedPatient.personne?.NOM}
              </h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Informations générales */}
              <div className="space-y-4 bg-white p-4 rounded-lg border border-gray-200">
                <div className="border-b border-gray-200 pb-3">
                  <h3 className="text-lg font-medium text-gray-900">Informations Générales</h3>
                </div>
                
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Nom complet:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.personne?.PRENOM} {selectedPatient.personne?.NOM}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Âge:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.personne?.DATE_NAISSANCE ? 
                        calculateAge(selectedPatient.personne.DATE_NAISSANCE) : 'N/A'} ans
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Genre:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.personne?.GENRE === 'M' ? 'Homme' : 
                      selectedPatient.personne?.GENRE === 'F' ? 'Femme' : 'Non spécifié'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Téléphone:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.personne?.TELEPHONE || 'Non renseigné'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Email:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.personne?.EMAIL || 'Non renseigné'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Service:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.lit?.salle?.service?.NOM_SERVICE || 'Non assigné'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Localisation:</span>
                    <span className="text-sm text-gray-900">
                      Salle {selectedPatient.lit?.salle?.NOM_SALLE || 'N/A'} - 
                      Lit {selectedPatient.lit?.NUM_LIT || 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-500">Date d'admission:</span>
                    <span className="text-sm text-gray-900">
                      {selectedPatient.DATE_ADMISSION ? 
                        new Date(selectedPatient.DATE_ADMISSION).toLocaleDateString('fr-FR') : 'Non renseignée'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Régime et restrictions */}
              <div className="space-y-4 bg-white p-4 rounded-lg border border-gray-200">
                <div className="border-b border-gray-200 pb-3">
                  <h3 className="text-lg font-medium text-gray-900">Régime et Restrictions</h3>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Pathologies:</span>
                    <div className="mt-1 space-y-1">
                      {selectedPatient.pathologies && selectedPatient.pathologies.length > 0 ? (
                        selectedPatient.pathologies.map((patho, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Heart className="h-3 w-3 text-blue-500" />
                            <span className="text-sm text-gray-900">{patho.NOM_PATHOLOGIE}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-sm text-gray-500">Aucune pathologie connue</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Allergies:</span>
                    <div className="mt-1 space-y-1">
                      {selectedPatient.allergies && selectedPatient.allergies.length > 0 ? (
                        selectedPatient.allergies.map((allergie, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <AlertTriangle className="h-3 w-3 text-red-500" />
                            <span className="text-sm text-gray-900">{allergie.NOM_ALLERGIE}</span>
                          </div>
                        ))
                      ) : (
                        <span className="text-sm text-gray-500">Aucune allergie connue</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Menu personnalisé:</span>
                    <div className="mt-1">
                      {selectedPatient.menu_specialise.length > 0 ? (
                        <div className="p-3 bg-green-50 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Actif
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-yellow-50 rounded-lg">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            À définir
                          </span>
                          <p className="text-sm text-gray-600 mt-1">Aucun menu personnalisé assigné</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Menu Modal */}
      {showMenuModal && selectedPatient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <h2 className="text-xl font-bold">
                  {selectedPatient.menu_specialise.length > 0 ? "Menu Personnalisé" : "Menu Standard"} - {selectedPatient.personne?.PRENOM} {selectedPatient.personne?.NOM}
                </h2>
                {hasModifications() && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
                    <Star className="h-4 w-4 mr-1" />
                    Modifications en cours
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setShowMenuModal(false);
                  setSelectedRepas(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Liste des Repas */}
              <div className="space-y-4 bg-white p-4 rounded-lg border border-gray-200">
                <div className="border-b border-gray-200 pb-3">
                  <h3 className="text-lg font-medium text-gray-900">Repas Disponibles</h3>
                  <p className="text-sm text-gray-500 mt-1">Cliquez sur un repas pour voir ses plats</p>
                </div>
                
                <div className="space-y-2">
                  {(() => {
                    // Déterminer quelle source de repas utiliser
                    const hasMenuSpeciale = selectedPatient.menu_specialise.length > 0;
                    const hasMenuStandard = selectedPatient.lit.salle.service.menu_standard && 
                                          selectedPatient.lit.salle.service.menu_standard.length > 0 &&
                                          selectedPatient.lit.salle.service.menu_standard[0].menu.repas;
                    
                    const repasSource = hasMenuSpeciale ? selectedPatient.menu_specialise[0].menu.repas : 
                                        hasMenuStandard ? selectedPatient.lit.salle.service.menu_standard[0].menu.repas : 
                                        null;
                    
                    if (!repasSource) {
                      return <p className="text-sm text-gray-500 p-3 text-center">Aucun repas disponible</p>;
                    }
                    
                    return repasSource.map((repas : Repas) => {
                      const hasRepasModifications = menuModifications.find(rm => rm.repasId === repas.ID_REPAS)?.platModifications.length > 0;
                      
                      return (
                        <div 
                          key={repas.ID_REPAS} 
                          className={`p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                            selectedRepas?.ID_REPAS === repas.ID_REPAS 
                              ? 'border-blue-500 bg-blue-50' 
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                          onClick={() => setSelectedRepas(repas)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className={`text-md font-medium ${
                                  selectedRepas?.ID_REPAS === repas.ID_REPAS 
                                    ? 'text-blue-900' 
                                    : 'text-gray-900'
                                }`}>
                                  {repas.NOM_REPAS}
                                </h4>
                                {hasRepasModifications && (
                                  <Star className="h-4 w-4 text-orange-500" title="Repas modifié" />
                                )}
                              </div>
                              <p className={`text-sm ${
                                selectedRepas?.ID_REPAS === repas.ID_REPAS 
                                  ? 'text-blue-600' 
                                  : 'text-gray-600'
                              }`}>
                                {repas.HORAIRE.split('T')[0]} - {repas.HORAIRE.split('T')[1].split('.')[0].split(':').slice(0,2).join(':')}h
                              </p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                                {repas.plats ? repas.plats.length : 0} plat{repas.plats && repas.plats.length > 1 ? 's' : ''}
                              </span>
                              {selectedRepas?.ID_REPAS === repas.ID_REPAS && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              {/* Plats du repas sélectionné */}
              <div className="space-y-4 bg-white p-4 rounded-lg border border-gray-200">
                <div className="border-b border-gray-200 pb-3">
                  <h3 className="text-lg font-medium text-gray-900">
                    {selectedRepas ? `Plats - ${selectedRepas.NOM_REPAS}` : 'Plats'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    {selectedRepas ? `Horaire: ${selectedRepas.HORAIRE.split('T')[0]} - ${selectedRepas.HORAIRE.split('T')[1].split('.')[0].split(':').slice(0,2).join(':')}h` : 'Sélectionnez un repas pour voir ses plats'}
                  </p>
                </div>
                
                <div className="space-y-3">
                  {selectedRepas && selectedRepas.plats && selectedRepas.plats.length > 0 ? (
                    selectedRepas.plats.map((originalPlat) => {
                      const currentPlat = getCurrentPlat(selectedRepas, originalPlat);
                      const isModified = currentPlat.ID_PLAT !== originalPlat.ID_PLAT;
                      const allergenCheck = checkPlatAllergens(currentPlat, selectedPatient.allergies);
                      
                      return (
                        <div key={originalPlat.ID_PLAT} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                          <div className="flex justify-between items-start">
                            <div className="flex-1 mr-3">
                              <div className="flex items-center space-x-2 mb-2">
                                <h4 className="text-md font-medium text-gray-900">
                                  {currentPlat.NOM_PLAT}
                                </h4>
                                {isModified && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    <Star className="h-3 w-3 mr-1" />
                                    Modifié
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 mb-2">
                                {currentPlat.DESCRIPTION || 'Aucune description disponible'}
                              </p>
                              {isModified && (
                                <p className="text-xs text-gray-500 italic">
                                  Remplace: {originalPlat.NOM_PLAT}
                                </p>
                              )}
                            </div>
                            
                            <div className="flex flex-col items-end space-y-2">
                              {allergenCheck.hasDangerousAllergen ? (
                                <div className="flex flex-col space-y-1 items-end">
                                  {allergenCheck.dangerousAllergens.map((allergy, index) => (
                                    <span key={index} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full flex items-center">
                                      <AlertTriangle className="h-3 w-3 mr-1" />
                                      {allergy}
                                    </span>
                                  ))}
                                  <button 
                                    className="mt-1 p-1 bg-orange-500 text-white rounded hover:bg-orange-600 transition-colors"
                                    title="Modifier le plat"
                                    onClick={() => handleModifyPlat(currentPlat)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center space-x-1">
                                  <Check className="h-5 w-5 text-green-500" />
                                  <span className="text-xs text-green-600">Compatible</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : selectedRepas ? (
                    <div className="p-6 text-center">
                      <Utensils className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-500">Aucun plat disponible pour ce repas</p>
                    </div>
                  ) : (
                    <div className="p-6 text-center">
                      <Utensils className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-500">Sélectionnez un repas dans la liste de gauche</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Informations du menu et résumé des modifications */}
            <div className="mt-6 space-y-4">
              {/* Informations du menu */}
              {selectedPatient.lit.salle.service.menu_standard &&
                selectedPatient.lit.salle.service.menu_standard.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Informations du menu</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                    {selectedPatient.menu_specialise.length === 0 ? (
                      <div>
                      <span className="font-medium">Service:</span> {selectedPatient.lit.salle.service.NOM_SERVICE}
                    </div>
                    ) : (
                      <div>
                        <span className="font-medium">Service:</span> {selectedPatient.lit.salle.service.NOM_SERVICE} / <span className="font-medium">Salle:</span> {selectedPatient.lit.salle.NOM_SALLE} / <span className="font-medium">Lit:</span> {selectedPatient.lit.NUM_LIT}
                      </div>
                    )}
                    <div>
                      <span className="font-medium">Date de création:</span> {
                        selectedPatient.lit.salle.service.menu_standard[0].menu.DATE_CREATION 
                          ? new Date(selectedPatient.lit.salle.service.menu_standard[0].menu.DATE_CREATION).toLocaleDateString('fr-FR')
                          : 'Non renseignée'
                      }
                    </div>
                    <div>
                      <span className="font-medium">Période:</span> {
                        selectedPatient.lit.salle.service.menu_standard[0].menu.DATE_DEBUT
                          ? `${new Date(selectedPatient.lit.salle.service.menu_standard[0].menu.DATE_DEBUT).toLocaleDateString('fr-FR')} - ${new Date(selectedPatient.lit.salle.service.menu_standard[0].menu.DATE_FIN).toLocaleDateString('fr-FR')}`
                          : 'Non renseignée'
                      }
                    </div>
                  </div>
                </div>
              )}

              {/* Résumé des modifications */}
              {hasModifications() && (
                <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                  <h4 className="text-sm font-medium text-orange-900 mb-3 flex items-center">
                    <Star className="h-4 w-4 mr-2" />
                    Modifications en cours
                  </h4>
                  <div className="space-y-2">
                    {menuModifications.map((repasModif) => {
                      if (repasModif.platModifications.length === 0) return null;
                      const repas = selectedPatient.lit.salle.service.menu_standard[0].menu.repas.find(r => r.ID_REPAS === repasModif.repasId);
                      return (
                        <div key={repasModif.repasId} className="text-sm text-orange-800">
                          <span className="font-medium">{repas?.NOM_REPAS}:</span> {repasModif.platModifications.length} plat{repasModif.platModifications.length > 1 ? 's' : ''} modifié{repasModif.platModifications.length > 1 ? 's' : ''}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowMenuModal(false);
                  setSelectedRepas(null);
                }}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Fermer
              </button>

              {/* Bouton pour créer le menu personnalisé */}
              {hasModifications() && (
                <button
                  onClick={createPersonalizedMenu}
                  disabled={isCreatingMenu}
                  className={`px-6 py-2 rounded-lg flex items-center space-x-2 ${
                    isCreatingMenu
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  {isCreatingMenu ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Création en cours...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Créer menu personnalisé</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de modification des plats */}
      {showPlatModificationModal && selectedPlatToModify && selectedPatient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">
                Remplacer le plat allergène
              </h2>
              <button
                onClick={() => {
                  setShowPlatModificationModal(false);
                  setSelectedPlatToModify(null);
                  setSelectedReplacementPlat(null);
                  setShowMenuModal(true); // Revenir au modal du menu
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Plat actuel */}
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <h3 className="text-lg font-medium text-red-800 mb-2">Plat actuel (allergène)</h3>
              <div className="space-y-2">
                <p className="font-medium text-gray-900">{selectedPlatToModify.NOM_PLAT}</p>
                <p className="text-sm text-gray-600">{selectedPlatToModify.DESCRIPTION}</p>
                <div className="flex flex-wrap gap-1">
                  {checkPlatAllergens(selectedPlatToModify, selectedPatient.allergies).dangerousAllergens.map((allergy, index) => (
                    <span key={index} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">
                      <AlertTriangle className="h-3 w-3 inline-block mr-1" />
                      {allergy}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Plats de remplacement */}
            <div className="mb-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Choisir un plat de remplacement</h3>
              
              {loadingPlats ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-gray-600">Chargement des plats disponibles...</div>
                </div>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {getCompatiblePlats(availablePlats, selectedPatient.allergies).map((plat) => (
                    <div 
                      key={plat.ID_PLAT} 
                      className={`p-3 border rounded-lg cursor-pointer transition-all duration-200 ${
                        selectedReplacementPlat?.ID_PLAT === plat.ID_PLAT 
                          ? 'border-green-500 bg-green-50' 
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedReplacementPlat(plat)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h4 className={`font-medium ${
                            selectedReplacementPlat?.ID_PLAT === plat.ID_PLAT 
                              ? 'text-green-900' 
                              : 'text-gray-900'
                          }`}>
                            {plat.NOM_PLAT}
                          </h4>
                          <p className={`text-sm ${
                            selectedReplacementPlat?.ID_PLAT === plat.ID_PLAT 
                              ? 'text-green-600' 
                              : 'text-gray-600'
                          }`}>
                            {plat.DESCRIPTION || 'Aucune description disponible'}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full flex items-center">
                            <Check className="h-3 w-3 mr-1" />
                            Compatible
                          </span>
                          {selectedReplacementPlat?.ID_PLAT === plat.ID_PLAT && (
                            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {getCompatiblePlats(availablePlats, selectedPatient.allergies).length === 0 && (
                    <div className="p-6 text-center">
                      <AlertTriangle className="h-12 w-12 text-yellow-300 mx-auto mb-3" />
                      <p className="text-sm text-gray-500">Aucun plat compatible trouvé</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => {
                  setShowPlatModificationModal(false);
                  setSelectedPlatToModify(null);
                  setSelectedReplacementPlat(null);
                  setShowMenuModal(true);
                }}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Annuler
              </button>
              <button
                onClick={handleSaveModification}
                disabled={!selectedReplacementPlat}
                className={`px-4 py-2 rounded-lg flex items-center space-x-2 ${
                  !selectedReplacementPlat
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                <Save className="h-4 w-4" />
                <span>Sauvegarder modification</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyPatients;