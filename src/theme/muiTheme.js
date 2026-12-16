import { createTheme } from '@mui/material/styles';

/**
 * Global MUI Theme for NIICT — modern, airy SaaS-grade form inputs across
 * Admin & Public MUI forms: soft slate resting surface (#F8FAFC) that lifts
 * smoothly to pure #FFFFFF with a subtle focus halo on interaction.
 */
const muiTheme = createTheme({
  palette: {
    primary: {
      main: '#2563EB',
      dark: '#1D4ED8',
      light: '#EFF6FF'
    },
    error: {
      main: '#DC2626'
    },
    text: {
      primary: '#0F172A',
      secondary: '#475569'
    }
  },
  typography: {
    fontFamily: '"Poppins", "Inter", system-ui, -apple-system, sans-serif'
  },
  shape: {
    borderRadius: 12
  },
  components: {
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: '12px',
          backgroundColor: '#F8FAFC',
          color: '#0F172A',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
          transition: 'border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#CBD5E1',
            borderWidth: '1.25px',
            transition: 'border-color 0.18s ease, border-width 0.15s ease'
          },
          '&:hover:not(.Mui-disabled):not(.Mui-focused)': {
            backgroundColor: '#FFFFFF',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#94A3B8'
            }
          },
          '&.Mui-focused': {
            backgroundColor: '#FFFFFF',
            boxShadow: '0 0 0 4px rgba(37, 99, 235, 0.12), 0 2px 6px rgba(15, 23, 42, 0.05)'
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#2563EB',
            borderWidth: '2px'
          },
          '&.Mui-error': {
            backgroundColor: '#FEF2F2'
          },
          '&.Mui-error.Mui-focused': {
            backgroundColor: '#FFFFFF',
            boxShadow: '0 0 0 3.5px rgba(220, 38, 38, 0.13)'
          },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': {
            borderColor: '#EF4444'
          },
          '&.Mui-disabled': {
            backgroundColor: '#F1F5F9',
            boxShadow: 'none',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: '#E2E8F0'
            }
          }
        },
        input: {
          color: '#0F172A',
          fontWeight: 500,
          fontSize: '0.915rem',
          '&::placeholder': {
            color: '#94A3B8',
            opacity: 1,
            fontWeight: 400
          }
        },
        inputSizeSmall: {
          paddingTop: '10px',
          paddingBottom: '10px'
        }
      }
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: '#64748B',
          fontWeight: 500,
          fontSize: '0.88rem',
          '&.MuiInputLabel-shrink': {
            backgroundColor: '#FFFFFF',
            paddingLeft: '5px',
            paddingRight: '5px',
            borderRadius: '4px',
            fontWeight: 600,
            color: '#475569'
          },
          '&.Mui-focused': {
            color: '#2563EB',
            fontWeight: 700
          },
          '&.Mui-error': {
            color: '#DC2626'
          }
        }
      }
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          color: '#0F172A',
          fontWeight: 500,
          fontSize: '0.915rem'
        },
        icon: {
          color: '#64748B'
        }
      }
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          marginLeft: '4px',
          marginTop: '5px',
          fontSize: '0.75rem',
          color: '#64748B',
          '&.Mui-error': {
            color: '#DC2626',
            fontWeight: 500
          }
        }
      }
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          marginTop: '6px',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 14px 36px -4px rgba(15, 23, 42, 0.14), 0 4px 12px -2px rgba(15, 23, 42, 0.05)'
        },
        list: {
          padding: '6px'
        }
      }
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: '9px',
          marginBottom: '2px',
          fontSize: '0.88rem',
          fontWeight: 500,
          color: '#1E293B',
          paddingTop: '8px',
          paddingBottom: '8px',
          '&:hover': {
            backgroundColor: '#F1F5F9'
          },
          '&.Mui-selected': {
            backgroundColor: '#EFF6FF',
            color: '#1D4ED8',
            fontWeight: 700,
            '&:hover': {
              backgroundColor: '#DBEAFE'
            }
          }
        }
      }
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          marginTop: '6px',
          borderRadius: '14px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 14px 36px -4px rgba(15, 23, 42, 0.14), 0 4px 12px -2px rgba(15, 23, 42, 0.05)'
        },
        listbox: {
          padding: '6px',
          '& .MuiAutocomplete-option': {
            borderRadius: '9px',
            marginBottom: '2px',
            fontSize: '0.88rem',
            paddingTop: '8px',
            paddingBottom: '8px',
            '&[aria-selected="true"]': {
              backgroundColor: '#EFF6FF',
              fontWeight: 600
            },
            '&.Mui-focused': {
              backgroundColor: '#F1F5F9'
            }
          }
        }
      }
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          color: '#94A3B8',
          '&.Mui-checked': {
            color: '#2563EB'
          }
        }
      }
    },
    MuiSwitch: {
      styleOverrides: {
        switchBase: {
          '&.Mui-checked': {
            color: '#2563EB',
            '& + .MuiSwitch-track': {
              backgroundColor: '#2563EB'
            }
          }
        }
      }
    }
  }
});

export default muiTheme;
