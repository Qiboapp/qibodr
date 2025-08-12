import React from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../../../zustand/authStore';
import { auth } from '../../../../../FirebaseConfig';

const Profile = () => {
  // Replace this with your actual user data from useAuthStore
  const user = useAuthStore(state => state.user);
  
  // Mock user data based on your Firebase schema
//   const user = {
//     "createdAt": {"nanoseconds": 508000000, "seconds": 1754780905, "type": "firestore/timestamp/1.0"}, 
//     "currentHospitalName": "AMCH", 
//     "dateOfBirth": "2001-03-28T22:59:00.000Z", 
//     "education": [{"degree": "MBBS", "institute": "GMCH", "year": "2023"}], 
//     "email": "bishaldoctor1@gmail.com", 
//     "emailVerified": false, 
//     "experienceMonths": 2, 
//     "experienceYears": 1, 
//     "gender": "male", 
//     "isProfileComplete": true, 
//     "licenseNumber": "INAS123098", 
//     "name": "Bishal Thakuria", 
//     "phone": "9101147348", 
//     "profilePhoto": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=400&fit=crop&crop=face",
//     "registrationCouncil": "AES", 
//     "role": "doctor", 
//     "specialization": "Cardiology", 
//     "uid": "MzOuGwwYbgOn2X2y2toieJy1fU43"
//   };

  // Mock statistics (you can replace with real data from your backend)
  const mockStats = {
    totalEarnings: 45780,
    monthlyEarnings: 12450,
    totalConsultations: 324,
    monthlyConsultations: 89,
    rating: 4.8,
    reviewCount: 156,
    weeklyConsultations: [12, 18, 15, 22, 19, 25, 16], // Last 7 days
    availabilityStatus: 'Available'
  };
  
  const formatCurrency = (amount) => {
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const renderStatCard = (title, value, icon, subtitle = null, color = '#015FFF') => (
    <View style={styles.statCard}>
      <View style={styles.statHeader}>
        <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={styles.statTitle}>{title}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
      {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
    </View>
  );

  const renderWeeklyChart = () => (
    <View style={styles.chartContainer}>
      <Text style={styles.chartTitle}>Weekly Consultations</Text>
      <View style={styles.chart}>
        {mockStats.weeklyConsultations.map((value, index) => (
          <View key={index} style={styles.chartBar}>
            <View 
              style={[
                styles.bar, 
                { 
                  height: (value / Math.max(...mockStats.weeklyConsultations)) * 60,
                  backgroundColor: index === 6 ? '#015FFF' : '#e5e5e5'
                }
              ]} 
            />
            <Text style={styles.barLabel}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][index]}</Text>
          </View>
        ))}
      </View>
    </View>
  );

  const handleSignOut = async () => {
    try {
      // If using Firebase Auth in Expo, ensure you use modular API
      // await signOut(auth);

      await auth.signOut();
    //   console.log('User signed out!');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };


  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text className='text-3xl font-bold text-gray-500'>Profile</Text>
        <TouchableOpacity style={styles.settingsButton}>
          <Ionicons name="settings-outline" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      {/* Profile Section */}
      <View style={styles.profileSection}>
        <View style={styles.profileImageContainer}>
          <Image 
            source={{ uri: user.profilePhoto || 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=400&fit=crop&crop=face' }} 
            style={styles.profileImage}
          />
          <View style={[styles.statusIndicator, { backgroundColor: '#22c55e' }]} />
        </View>
        
        <View style={styles.profileInfo}>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <Text style={styles.specialization}>{user.specialization}</Text>
          <Text style={styles.hospital}>{user.currentHospitalName}</Text>
        </View>

        <View style={styles.experienceContainer}>
          <Text style={styles.experienceText}>
            {user.experienceYears}y {user.experienceMonths}m Experience
          </Text>
          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color="#015FFF" />
            <Text style={styles.ratingText}>{mockStats.rating}</Text>
            <Text style={styles.reviewCount}>({mockStats.reviewCount} reviews)</Text>
          </View>
        </View>
      </View>

      {/* Stats Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statsRow}>
          {renderStatCard(
            'Total Earnings', 
            formatCurrency(mockStats.totalEarnings), 
            'wallet-outline',
            'All time',
            '#015FFF'
          )}
          {renderStatCard(
            'This Month', 
            formatCurrency(mockStats.monthlyEarnings), 
            'trending-up-outline',
            'Monthly earnings',
            '#009900'
          )}
        </View>
        
        <View style={styles.statsRow}>
          {renderStatCard(
            'Consultations', 
            mockStats.totalConsultations.toString(), 
            'people-outline',
            'Total patients',
            '#f97316'
          )}
          {renderStatCard(
            'This Month', 
            mockStats.monthlyConsultations.toString(), 
            'calendar-outline',
            'Monthly consultations',
            '#6b7280'
          )}
        </View>
      </View>

      {/* Weekly Chart */}
      {renderWeeklyChart()}

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionIcon}>
            <Ionicons name="calendar-outline" size={20} color="#015FFF" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Schedule Management</Text>
            <Text style={styles.actionSubtitle}>Manage your availability</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionIcon}>
            <Ionicons name="document-text-outline" size={20} color="#015FFF" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Medical Records</Text>
            <Text style={styles.actionSubtitle}>View patient history</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionIcon}>
            <Ionicons name="card-outline" size={20} color="#015FFF" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Earnings Report</Text>
            <Text style={styles.actionSubtitle}>Detailed financial report</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionItem}>
          <View style={styles.actionIcon}>
            <Ionicons name="person-outline" size={20} color="#015FFF" />
          </View>
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Edit Profile</Text>
            <Text style={styles.actionSubtitle}>Update your information</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <View style={styles.logoutContainer}>
        {/* <Text style={styles.sectionTitle}>Login</Text> */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={() => {
            // Add your logout logic here
            // Example: useAuthStore.getState().logout();
            // console.log('Logging out...');
            handleSignOut();
          }}
        >
          <Ionicons name="log-out-outline" size={20} color="#ef4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingsButton: {
    padding: 8,
  },
  profileSection: {
    paddingHorizontal: 20,
    alignItems: 'center',
    marginBottom: 30,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#f3f4f6',
  },
  statusIndicator: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  profileInfo: {
    alignItems: 'center',
    marginBottom: 16,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  specialization: {
    fontSize: 16,
    fontWeight: '600',
    color: '#015FFF',
    marginBottom: 4,
  },
  hospital: {
    fontSize: 14,
    color: '#374151',
  },
  experienceContainer: {
    alignItems: 'center',
  },
  experienceText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 4,
    marginRight: 8,
  },
  reviewCount: {
    fontSize: 14,
    color: '#6b7280',
  },
  statsGrid: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  statTitle: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 11,
    color: '#9ca3af',
  },
  chartContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 80,
    paddingHorizontal: 10,
  },
  chartBar: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: 20,
    backgroundColor: '#e5e5e5',
    borderRadius: 2,
    marginBottom: 8,
  },
  barLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  quickActions: {
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#015FFF' + '10',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  logoutContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    marginTop: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fef2f2',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
    marginLeft: 8,
  },
};

export default Profile;